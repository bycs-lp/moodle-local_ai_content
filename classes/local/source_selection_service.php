<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace local_ai_content\local;

/**
 * Service for context-specific source selection.
 *
 * Obtain it via dependency injection (constructor injection or {@see \core\di::get()}).
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection_service {
    /**
     * @var int Maximum number of importable courses listed at once.
     *
     * Also the maximum page size of the importable courses route, deliberately above the maximum page size of 100 of the
     * REST style guide: users who teach or train are often enrolled in more than 100 courses and still want to pick them
     * from a list, so the course autocomplete loads one page with all of them. With more courses the user has to search.
     */
    public const MAX_LISTED_COURSES = 1000;

    /**
     * Constructor.
     *
     * @param embedding_model_resolver $modelresolver Resolver of the embedding model of the current user.
     * @param source_selection_store $selectionstore Store of the source selections of contexts.
     * @param source_access $sourceaccess Checks whether a user may retrieve from a source.
     * @param access_guard $accessguard Enforces the access rules for the current user.
     * @param course_structure $coursestructure Reader of the course structure.
     */
    public function __construct(
        /** @var embedding_model_resolver Resolver of the embedding model of the current user. */
        private readonly embedding_model_resolver $modelresolver,
        /** @var source_selection_store Store of the source selections of contexts. */
        private readonly source_selection_store $selectionstore,
        /** @var source_access Checks whether a user may retrieve from a source. */
        private readonly source_access $sourceaccess,
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
        /** @var course_structure Reader of the course structure. */
        private readonly course_structure $coursestructure,
    ) {
    }

    /**
     * Return all sources selectable for this context.
     *
     * The available sources are:
     *  - module sources of the course the context belongs to;
     *  - document and external sources attached to any context on the path from the system context down to the
     *    given context (i.e. the context itself and all its ancestors).
     *
     * Only sources passing {@see is_selectable()} are returned.
     *
     * Each entry in the returned array contains:
     *  - id            (int)     the local_ai_content_sources record ID
     *  - cmId          (?int)    the course module ID for module sources, null otherwise
     *  - name          (string)  the source display name
     *  - sourceType    (string)  one of source::TYPE_*
     *  - typeName      (string)  the human-readable type of the source (activity type for module sources)
     *  - iconUrl       (string)  the url of the activity icon for module sources, empty otherwise
     *  - origin        (string)  the name of the course or system the source belongs to
     *  - modes         (string[]) the selection modes the source can be selected with, see {@see get_selectable_modes()}
     *  - contentLength (?int)    the number of characters of the content, null if unknown
     *  - sectionId     (?int)    the id of the course section of activities in a course format with sections, null otherwise
     *  - outdated      (bool)    whether the index for the embedding model of the current user is outdated
     *
     * @param int $contextid Any Moodle context ID.
     * @return array Array of associative arrays as described above.
     */
    public function get_available_sources_for_context(int $contextid): array {
        $groups = $this->get_grouped_sources_for_context($contextid);
        return array_values(array_merge(
            $groups['globalDocuments'],
            $groups['courseActivities'],
            $groups['courseDocuments'],
            $groups['externalSources'],
        ));
    }

    /**
     * Return grouped selectable sources for the source-selection UI.
     *
     * The entries have the format described in {@see get_available_sources_for_context()}. The course activities are in
     * the order of the course page. In course formats with sections, courseSections lists the sections containing at least
     * one of the activities in course order, the activities reference them by sectionId.
     *
     * @param int $contextid Any Moodle context ID.
     * @return array{
     *   globalDocuments: array,
     *   courseActivities: array,
     *   courseDocuments: array,
     *   externalSources: array,
     *   courseSections: array<int, array{id: int, name: string}>
     * }
     */
    public function get_grouped_sources_for_context(int $contextid): array {
        global $USER;

        $context = \context_helper::instance_by_id($contextid);
        $coursecontext = $context->get_course_context(false);
        $userid = (int)$USER->id;
        $globaldocuments = $this->get_global_document_sources($userid);

        if ($coursecontext === false) {
            return $this->add_outdated_flags([
                'globalDocuments' => $globaldocuments,
                'courseActivities' => [],
                'courseDocuments' => [],
                'externalSources' => [],
            ]) + ['courseSections' => []];
        }

        [$courseactivities, $coursesections] = $this->get_course_activity_sources($coursecontext, $userid);
        $coursedocuments = $this->get_course_document_sources($coursecontext, $this->get_course_origin($coursecontext), $userid);

        $selectedsourceids = $this->selectionstore->get_sourceids_for_context($contextid);
        $externalsources = $this->get_selected_external_sources(
            $selectedsourceids,
            $coursecontext,
            array_merge($globaldocuments, $courseactivities, $coursedocuments),
            $userid,
        );

        return $this->add_outdated_flags([
            'globalDocuments' => $globaldocuments,
            'courseActivities' => $courseactivities,
            'courseDocuments' => $coursedocuments,
            'externalSources' => $externalsources,
        ]) + ['courseSections' => $coursesections];
    }

    /**
     * Return whether the current user searches all courses of the site for importable sources.
     *
     * Users viewing courses without participation (e.g. managers) may import from any course, so they search all
     * courses. All other users only get the courses they are enrolled in.
     *
     * @return bool True if all courses are searched, false if only the courses the user is enrolled in.
     */
    private function can_search_all_courses(): bool {
        return has_capability('moodle/course:view', \context_system::instance());
    }

    /**
     * Search the courses from which the current user can add external sources.
     *
     * Users who may view all courses (see {@see self::can_search_all_courses()}) search all courses of the site, all other
     * users the courses they are enrolled in. If all courses are searched and more than {@see self::MAX_LISTED_COURSES}
     * match, no courses but only their number is returned, so the user has to refine the search.
     *
     * @param int $contextid Any Moodle context ID, its course is not returned.
     * @param string $search The search term, empty for all courses.
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of courses per page.
     * @return array{courses: array<int, array{id:int,name:string,shortName:string}>, total: int} The courses of the page,
     *     sorted by name, and the number of all matching courses.
     */
    public function search_importable_courses(int $contextid, string $search, int $page, int $pagesize): array {
        $context = \context_helper::instance_by_id($contextid);
        $coursecontext = $context->get_course_context(false);
        if ($coursecontext === false) {
            return ['courses' => [], 'total' => 0];
        }

        $search = trim($search);
        $searchall = $this->can_search_all_courses();
        if ($searchall) {
            // search_courses() checks every matching course in PHP, far too expensive for all courses of a large site.
            // Users who may view all courses see almost every matching course, so the matches are counted in SQL first.
            $matching = $this->count_matching_courses($search);
            if ($matching > self::MAX_LISTED_COURSES) {
                return ['courses' => [], 'total' => $matching];
            }
        }

        $criteria = ['search' => $search, 'limittoenrolled' => !$searchall];
        // The own course cannot be excluded in the query, so the courses are fetched from the start up to one course
        // behind the requested page and the page is cut out after removing the own course.
        $options = ['sort' => ['fullname' => 1], 'limit' => $page * $pagesize + 1];
        $requiredcapabilities = ['local/ai_content:usesource'];
        $found = \core_course_category::search_courses($criteria, $options, $requiredcapabilities);
        $courses = [];
        foreach ($found as $course) {
            if ((int) $course->id === (int) $coursecontext->instanceid) {
                continue;
            }
            $courses[] = [
                'id' => (int) $course->id,
                'name' => $course->get_formatted_fullname(),
                'shortName' => $course->get_formatted_shortname(),
            ];
        }

        // Read from the cache filled by the search. If the own course matches behind the fetched courses, the total
        // contains it, which only happens if there are more courses than the requested pages anyway.
        $total = \core_course_category::search_courses_count($criteria, $options, $requiredcapabilities);
        if (count($courses) < count($found)) {
            $total--;
        }

        return [
            'courses' => array_slice($courses, ($page - 1) * $pagesize, $pagesize),
            'total' => $total,
        ];
    }

    /**
     * Count the courses of the site matching the search term in one query, without checking any capability.
     *
     * Matches the search term like {@see get_courses_search()}: every word has to occur in the summary, the full name,
     * the ID number or the short name. Its +/- operators are not supported, so the number may differ for such terms.
     *
     * @param string $search The search term, empty for all courses.
     * @return int The number of matching courses, without the site course.
     */
    private function count_matching_courses(string $search): int {
        global $DB;

        $concat = $DB->sql_concat("COALESCE(c.summary, '')", "' '", 'c.fullname', "' '", 'c.idnumber', "' '", 'c.shortname');
        $conditions = ['c.id <> :siteid'];
        $params = ['siteid' => SITEID];
        foreach (preg_split('/\s+/', $search, -1, PREG_SPLIT_NO_EMPTY) as $index => $term) {
            $conditions[] = $DB->sql_like($concat, ":term{$index}", false);
            $params["term{$index}"] = '%' . $DB->sql_like_escape($term) . '%';
        }

        return $DB->count_records_sql('SELECT COUNT(1) FROM {course} c WHERE ' . implode(' AND ', $conditions), $params);
    }

    /**
     * Return importable source options for one selected course.
     *
     * @param int $contextid Any Moodle context ID.
     * @param int $sourcecourseid Course ID to load source options from.
     * @return array{courseActivities: array, courseDocuments: array}
     */
    public function get_importable_sources_for_course(int $contextid, int $sourcecourseid): array {
        global $USER;

        $context = \context_helper::instance_by_id($contextid);
        $targetcoursecontext = $context->get_course_context(false);
        if ($targetcoursecontext === false || $sourcecourseid <= 0 || $sourcecourseid === (int)$targetcoursecontext->instanceid) {
            return [
                'courseActivities' => [],
                'courseDocuments' => [],
            ];
        }

        $sourcecoursecontext = \context_course::instance($sourcecourseid, MUST_EXIST);
        $this->accessguard->require_capability('local/ai_content:usesource', $sourcecoursecontext);
        $this->accessguard->require_course_access($sourcecoursecontext);

        $userid = (int)$USER->id;
        $modinfo = get_fast_modinfo($sourcecourseid, $userid);
        $origin = format_string($modinfo->get_course()->fullname, true, ['context' => $sourcecoursecontext]);
        // The import list is flat, so the sections are not needed.
        [$courseactivities] = $this->get_module_entries($modinfo, $origin);

        return $this->add_outdated_flags([
            'courseActivities' => $courseactivities,
            'courseDocuments' => $this->get_course_document_sources($sourcecoursecontext, $origin, $userid),
        ]);
    }

    /**
     * Return the selectable document sources of a course the user may use, sorted by name.
     *
     * @param \context_course $coursecontext The context of the course.
     * @param string $origin The formatted name of the course.
     * @param int $userid User ID.
     * @return array[] The source entries.
     */
    private function get_course_document_sources(\context_course $coursecontext, string $origin, int $userid): array {
        $documents = array_filter(
            source::get_records_by_contextids([$coursecontext->id]),
            static fn(source $source): bool => $source->get_sourcetype() !== source::TYPE_MODULE
        );
        $modes = $this->get_selectable_modes_for_sources($documents);
        $selectable = array_filter($documents, static fn(source $source): bool => $modes[$source->get_id()] !== []);

        $coursedocuments = [];
        foreach ($this->sourceaccess->filter_accessible_sources($selectable, $userid) as $documentsource) {
            $coursedocuments[] = $this->build_entry($documentsource, (string)$documentsource->get_name(), $origin,
                $modes[$documentsource->get_id()]);
        }

        usort($coursedocuments, static fn(array $a, array $b): int => strcmp((string)$a['name'], (string)$b['name']));
        return $coursedocuments;
    }

    /**
     * Return the formatted name of a course as origin of its sources.
     *
     * @param \context_course $coursecontext The context of the course.
     * @return string The formatted course name.
     */
    private function get_course_origin(\context_course $coursecontext): string {
        return format_string(get_course($coursecontext->instanceid)->fullname, true, ['context' => $coursecontext]);
    }

    /**
     * Add the flag "outdated" to grouped source entries.
     *
     * A source is outdated if its index for the embedding model of the current user is outdated, as this is the index
     * searched on retrieval.
     *
     * @param array<string, array[]> $groups Source entries grouped by any key, each entry with the key "id".
     * @return array<string, array[]> The groups with the key "outdated" added to every entry.
     */
    private function add_outdated_flags(array $groups): array {
        $model = $this->modelresolver->get_current_model();
        $sourceids = [];
        foreach ($groups as $entries) {
            foreach ($entries as $entry) {
                $sourceids[] = (int) $entry['id'];
            }
        }
        // Without an embedding model the user cannot search any source, so nothing is outdated for them.
        $indexes = $model === null ? [] : model_index::get_for_sources($sourceids);

        foreach ($groups as $key => $entries) {
            foreach ($entries as $position => $entry) {
                $index = $indexes[(int) $entry['id']][$model] ?? null;
                $groups[$key][$position]['outdated'] = $index?->get_status() === model_index::STATUS_OUTDATED;
            }
        }
        return $groups;
    }

    /**
     * Return global non-module sources the user may use.
     *
     * @param int $userid User ID.
     * @return array
     */
    private function get_global_document_sources(int $userid): array {
        $systemcontext = \context_system::instance();
        if (!has_capability('local/ai_content:useglobalsources', $systemcontext, $userid)) {
            return [];
        }

        $result = [];
        $sources = array_filter(
            source::get_records_by_contextids([$systemcontext->id]),
            static fn(source $source): bool => $source->get_sourcetype() !== source::TYPE_MODULE
        );
        $modes = $this->get_selectable_modes_for_sources($sources);
        foreach ($sources as $pathsource) {
            if ($modes[$pathsource->get_id()] === []) {
                continue;
            }
            $result[] = $this->build_entry($pathsource, (string)$pathsource->get_name(), get_string('coresystem'),
                $modes[$pathsource->get_id()]);
        }

        usort($result, static fn(array $a, array $b): int => strcmp((string)$a['name'], (string)$b['name']));
        return $result;
    }

    /**
     * Return the selectable module sources of the current course in the order of the course page.
     *
     * @param \context_course $coursecontext The context of the course.
     * @param int $userid User ID.
     * @return array{0: array[], 1: array[]} The source entries and the course sections containing them, see
     *  {@see get_module_entries()}.
     */
    private function get_course_activity_sources(\context_course $coursecontext, int $userid): array {
        $course = get_course($coursecontext->instanceid);
        $modinfo = get_fast_modinfo($course, $userid);
        return $this->get_module_entries($modinfo, format_string($course->fullname, true, ['context' => $coursecontext]));
    }

    /**
     * Build the entries of the selectable module sources of a course in the order of the course page.
     *
     * Activities of delegated sections (e.g. subsections) are listed after the module delegating the section, as part of
     * the section listed on the course page.
     *
     * @param \core_course\modinfo $modinfo The course module info of the course for the current user.
     * @param string $origin The formatted name of the course.
     * @return array{0: array[], 1: array<int, array{id: int, name: string}>} The source entries and, if the course format
     *  uses sections, the sections containing at least one entry (empty otherwise).
     */
    private function get_module_entries(\core_course\modinfo $modinfo, string $origin): array {
        $cms = $modinfo->get_cms();
        if (empty($cms)) {
            return [[], []];
        }

        $sourcebycmid = [];
        foreach (source::get_records_by_cmids(array_keys($cms)) as $modulesource) {
            $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
        }
        $modes = $this->get_selectable_modes_for_sources($sourcebycmid);

        $structure = $this->coursestructure->get_sections($modinfo);
        $usessections = $structure['usessections'];
        $entries = [];
        $sections = [];
        foreach ($structure['sections'] as $section) {
            $sectionhasentries = false;
            foreach ($section['cms'] as $cm) {
                $modulesource = $sourcebycmid[$cm->id] ?? null;
                if (!$cm->uservisible || $modulesource === null || $modes[$modulesource->get_id()] === []) {
                    continue;
                }
                $entry = $this->build_entry($modulesource, format_string($cm->name, true, ['context' => $cm->context]), $origin,
                    $modes[$modulesource->get_id()], $cm);
                $entry['sectionId'] = $usessections ? $section['id'] : null;
                $entries[] = $entry;
                $sectionhasentries = true;
            }
            if ($usessections && $sectionhasentries) {
                $sections[] = ['id' => $section['id'], 'name' => $section['name']];
            }
        }
        return [$entries, $sections];
    }

    /**
     * Build the entry of a source for the source-selection UI.
     *
     * @param source $source The source.
     * @param string $name The formatted display name.
     * @param string $origin The formatted name of the course or system the source belongs to.
     * @param string[] $modes The selection modes of the source, see {@see get_selectable_modes()}.
     * @param ?\core_course\cm_info $cm The course module of a module source, null for other sources.
     * @return array The entry in the format described in {@see get_available_sources_for_context()}.
     */
    private function build_entry(
        source $source,
        string $name,
        string $origin,
        array $modes,
        ?\core_course\cm_info $cm = null,
    ): array {
        $typename = match ($source->get_sourcetype()) {
            source::TYPE_MODULE => $cm !== null ? $this->get_module_type_name($cm->modname) : '',
            source::TYPE_DOCUMENT => get_string('sourcetype_document', 'local_ai_content'),
            default => get_string('sourcetype_external', 'local_ai_content'),
        };
        return [
            'id' => $source->get_id(),
            'cmId' => $source->get_cmid(),
            'name' => $name,
            'sourceType' => $source->get_sourcetype(),
            'typeName' => $typename,
            'iconUrl' => $cm !== null ? $cm->get_icon_url()->out(false) : '',
            'origin' => $origin,
            'modes' => $modes,
            'contentLength' => $source->get_contentlength(),
            'sectionId' => null,
        ];
    }

    /**
     * Return the human-readable name of an activity type.
     *
     * @param string $modname The module type, e.g. 'page'.
     * @return string The name of the activity type.
     */
    private function get_module_type_name(string $modname): string {
        return get_string('modulename', 'mod_' . $modname);
    }

    /**
     * Resolve currently selected foreign sources to show in the "external sources" section.
     *
     * @param int[] $selectedsourceids
     * @param \context_course $coursecontext
     * @param array $localsources The entries of the sources already listed as global documents or sources of the course.
     * @param int $userid
     * @return array
     */
    private function get_selected_external_sources(
        array $selectedsourceids,
        \context_course $coursecontext,
        array $localsources,
        int $userid,
    ): array {
        $localids = [];
        foreach ($localsources as $localsource) {
            $localids[(int)$localsource['id']] = true;
        }

        $candidates = array_diff_key(source::get_records_by_ids($selectedsourceids), $localids);
        $modes = $this->get_selectable_modes_for_sources($candidates);
        $selectable = array_filter($candidates, static fn(source $source): bool => $modes[$source->get_id()] !== []);
        $accessible = $this->sourceaccess->filter_accessible_sources($selectable, $userid);

        $courseidbycmid = source::get_module_courseids($accessible);
        \context_helper::preload_contexts_by_id(
            array_unique(array_map(static fn(source $source): int => $source->get_contextid(), $accessible))
        );
        $originlabels = $this->get_origin_labels($accessible);

        $externalsources = [];
        foreach ($accessible as $selectedsource) {
            if (!$this->is_external_to_course($selectedsource, $coursecontext, $courseidbycmid)) {
                continue;
            }
            $cmid = $selectedsource->get_cmid();
            // Accessible module sources have a course module.
            $cm = $selectedsource->get_sourcetype() === source::TYPE_MODULE
                ? get_fast_modinfo($courseidbycmid[$cmid])->get_cm($cmid)
                : null;
            $externalsources[] = $this->build_entry($selectedsource, (string)$selectedsource->get_name(),
                $originlabels[$selectedsource->get_id()], $modes[$selectedsource->get_id()], $cm);
        }

        usort($externalsources, static fn(array $a, array $b): int => strcmp((string)$a['name'], (string)$b['name']));
        return $externalsources;
    }

    /**
     * Return the selection modes a source can be selected with.
     *
     * Only enabled (shared) sources can be selected. The complete content can be added for Moodle sources (module/document),
     * which have content of their own. Searching needs retrievable vectors: Moodle sources once they have been indexed with
     * at least one embedding model, external sources always as their vectors are managed outside of Moodle. Whether a source
     * can be searched with the embedding model of a user is only decided on retrieval.
     *
     * @param source $source The source.
     * @return string[] The selection modes (source_selection_store::MODE_*), empty if the source cannot be selected.
     */
    public function get_selectable_modes(source $source): array {
        return $this->get_selectable_modes_for_sources([$source])[$source->get_id()];
    }

    /**
     * Return the selection modes several sources can be selected with, see {@see get_selectable_modes()}.
     *
     * Whether the sources are indexed is read with one query for all sources.
     *
     * @param source[] $sources The sources.
     * @return array<int, string[]> The selection modes indexed by source id, empty for sources which cannot be selected.
     */
    public function get_selectable_modes_for_sources(array $sources): array {
        $indexablesourceids = [];
        foreach ($sources as $source) {
            if ($source->get_enabled() && $source->get_sourcetype() !== source::TYPE_EXTERNAL) {
                $indexablesourceids[] = $source->get_id();
            }
        }
        $indexed = array_flip(model_index::get_indexed_sourceids($indexablesourceids));

        $modes = [];
        foreach ($sources as $source) {
            if (!$source->get_enabled()) {
                $modes[$source->get_id()] = [];
            } else if ($source->get_sourcetype() === source::TYPE_EXTERNAL) {
                $modes[$source->get_id()] = [source_selection_store::MODE_SEARCH];
            } else if (isset($indexed[$source->get_id()])) {
                $modes[$source->get_id()] = [source_selection_store::MODE_FULL, source_selection_store::MODE_SEARCH];
            } else {
                $modes[$source->get_id()] = [source_selection_store::MODE_FULL];
            }
        }
        return $modes;
    }

    /**
     * Whether a source may be offered in the source selection with at least one selection mode.
     *
     * @param source $source The source.
     * @return bool True if the source is selectable, see {@see get_selectable_modes()}.
     */
    public function is_selectable(source $source): bool {
        return !empty($this->get_selectable_modes($source));
    }

    /**
     * Whether an accessible source belongs to another course than the active one.
     *
     * @param source $source The source, accessible for the current user.
     * @param \context_course $coursecontext The context of the active course.
     * @param array<int, int> $courseidbycmid The courses of the course modules of module sources, see
     *  {@see source::get_module_courseids()}.
     * @return bool True if the source belongs to another course.
     */
    private function is_external_to_course(source $source, \context_course $coursecontext, array $courseidbycmid): bool {
        if ($source->get_sourcetype() === source::TYPE_MODULE) {
            // Accessible module sources have a course module.
            return $courseidbycmid[$source->get_cmid()] !== (int)$coursecontext->instanceid;
        }

        $sourcecontext = \context_helper::instance_by_id($source->get_contextid(), IGNORE_MISSING);
        if ($sourcecontext === false) {
            return false;
        }
        $sourcecoursecontext = $sourcecontext->get_course_context(false);
        if ($sourcecoursecontext === false) {
            return false;
        }
        return (int)$sourcecoursecontext->instanceid !== (int)$coursecontext->instanceid;
    }

    /**
     * Build the human-readable origin labels of sources: the name of the course or system they belong to.
     *
     * The names of the courses are read with one query for all sources.
     *
     * @param source[] $sources The sources.
     * @return array<int, string> The formatted labels indexed by source id, empty for sources belonging to neither a course
     *  nor the system.
     */
    private function get_origin_labels(array $sources): array {
        global $DB;

        $labels = [];
        $coursecontexts = [];
        foreach ($sources as $source) {
            $labels[$source->get_id()] = '';
            $sourcecontext = \context_helper::instance_by_id($source->get_contextid(), IGNORE_MISSING);
            if ($sourcecontext === false) {
                continue;
            }
            if ($sourcecontext->contextlevel === CONTEXT_SYSTEM) {
                $labels[$source->get_id()] = get_string('coresystem');
                continue;
            }
            $coursecontext = $sourcecontext->get_course_context(false);
            if ($coursecontext !== false) {
                $coursecontexts[$source->get_id()] = $coursecontext;
            }
        }
        if (empty($coursecontexts)) {
            return $labels;
        }

        $courseids = array_unique(array_map(static fn(\context $context): int => (int)$context->instanceid, $coursecontexts));
        [$insql, $params] = $DB->get_in_or_equal($courseids, SQL_PARAMS_NAMED, 'course');
        $fullnames = $DB->get_records_select_menu('course', "id {$insql}", $params, '', 'id, fullname');
        foreach ($coursecontexts as $sourceid => $coursecontext) {
            $labels[$sourceid] = format_string($fullnames[$coursecontext->instanceid], true, ['context' => $coursecontext]);
        }
        return $labels;
    }

    /**
     * Return the context ids on the path from the system context down to the given context.
     *
     * @param \context $context The context to resolve the path for.
     * @return int[] The context ids including the given context and all its ancestors.
     */
    public function get_context_path_ids(\context $context): array {
        $ids = $context->get_parent_context_ids(true);
        return array_values(array_map('intval', $ids));
    }

    /**
     * Return only the IDs of selectable local_ai_content_sources records for a context.
     *
     * Convenience wrapper around {@see get_available_sources_for_context()}.
     *
     * @param int $contextid Any Moodle context ID.
     * @return int[] Array of local_ai_content_sources record IDs.
     */
    public function get_available_sourceids_for_context(int $contextid): array {
        $records = $this->get_available_sources_for_context($contextid);
        return array_column($records, 'id');
    }

    /**
     * Return the currently saved selection of a context.
     *
     * @param int $contextid The Moodle context ID.
     * @return array{selectedSourceIds: string, fullSourceIds: string} The comma-separated ids of all selected sources and
     *  of the sources selected with their complete content, empty if nothing is saved.
     */
    public function get_selection(int $contextid): array {
        return $this->format_selection($this->selectionstore->get_modes_for_context($contextid));
    }

    /**
     * Save (replace) the selection of a context.
     *
     * Selected sources are searched unless they are listed in $fullsourceids, then their complete content is used. Ids of
     * sources which do not exist, are not accessible for the current user or cannot be selected with the requested mode are
     * dropped.
     *
     * @param int $contextid The Moodle context ID.
     * @param string $sourceids Comma-separated list of the selected local_ai_content_sources record IDs.
     * @param string $fullsourceids Comma-separated list of the selected source IDs whose complete content is used.
     * @return array{selectedSourceIds: string, fullSourceIds: string} The selection which has actually been stored, in the
     *  format of {@see get_selection()}.
     */
    public function save_selection(int $contextid, string $sourceids, string $fullsourceids = ''): array {
        global $USER;

        $requestedids = $sourceids === '' ? [] : explode(',', $sourceids);
        $fullids = $fullsourceids === '' ? [] : array_flip(array_map('intval', explode(',', $fullsourceids)));
        $sources = source::get_records_by_ids($requestedids);
        $selectablemodes = $this->get_selectable_modes_for_sources($sources);

        $requestedmodes = [];
        foreach ($sources as $sourceid => $source) {
            $requestedmodes[$sourceid] = isset($fullids[$sourceid])
                ? source_selection_store::MODE_FULL
                : source_selection_store::MODE_SEARCH;
        }
        $selectable = array_filter($sources, static fn(source $source): bool =>
            in_array($requestedmodes[$source->get_id()], $selectablemodes[$source->get_id()], true));

        $modes = [];
        foreach ($this->sourceaccess->filter_accessible_sources($selectable, (int)$USER->id) as $sourceid => $source) {
            $modes[$sourceid] = $requestedmodes[$sourceid];
        }

        $this->selectionstore->set_selection_for_context($contextid, $modes);
        return $this->format_selection($modes);
    }

    /**
     * Format a selection for the API.
     *
     * @param array<int, string> $modes The selection mode indexed by source id.
     * @return array{selectedSourceIds: string, fullSourceIds: string} See {@see get_selection()}.
     */
    private function format_selection(array $modes): array {
        ksort($modes);
        $fullmodes = array_filter($modes, static fn(string $mode): bool => $mode === source_selection_store::MODE_FULL);
        return [
            'selectedSourceIds' => implode(',', array_keys($modes)),
            'fullSourceIds' => implode(',', array_keys($fullmodes)),
        ];
    }
}
