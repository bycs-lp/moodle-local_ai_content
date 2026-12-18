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

use core\exception\access_denied_exception;
use core\exception\not_found_exception;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\selection_mode;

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
     */
    public function __construct(
        /** @var source_selection_store Store of the source selections of contexts. */
        private readonly source_selection_store $selectionstore,
        /** @var source_access Checks whether a user may retrieve from a source. */
        private readonly source_access $sourceaccess,
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
        /** @var source_selection_tree_builder Builder of the entries of the source-selection UI. */
        private readonly source_selection_tree_builder $treebuilder,
        /** @var course_structure Reader of the course structure. */
        private readonly course_structure $coursestructure,
        /** @var document_file_service Service for the files of document sources. */
        private readonly document_file_service $fileservice,
    ) {
    }

    /**
     * Return a document source for the preview in the source-selection UI of a context.
     *
     * Users who may change the selection preview every document they may use, all other users only the documents selected
     * for the context.
     *
     * @param \core\context $context The context of the source selection, access to it has to be checked by the caller.
     * @param source $source The document source.
     * @return array{id: int, name: string, description: string, content: string, fileName: ?string, fileUrl: ?string}
     *  The document; the content is the plain text, for documents created from a file the extracted text, empty until it
     *  is extracted.
     * @throws not_found_exception If the source is no document or the user may not use it.
     * @throws access_denied_exception If the user may neither change the selection nor is the document selected.
     */
    public function get_selectable_document(\core\context $context, source $source): array {
        if ($source->get_sourcetype() !== source::TYPE_DOCUMENT || $this->sourceaccess->filter_usable([$source]) === []) {
            // Documents the user may not use are reported like missing ones.
            throw new not_found_exception('source', $source->get_id());
        }
        if (
            !has_capability('local/ai_content:selectsources', $context)
            && !in_array($source->get_id(), $this->selectionstore->get_sourceids_for_context($context->id), true)
        ) {
            throw new access_denied_exception('nopermissions', 'error', '', get_capability_string('local/ai_content:selectsources'));
        }

        $file = $this->fileservice->get_file($source);
        return [
            'id' => $source->get_id(),
            'name' => (string) $source->get_name(),
            'description' => (string) $source->get_description(),
            'content' => (string) $source->get_content(),
            'fileName' => $file?->get_filename(),
            'fileUrl' => $file === null ? null : $this->fileservice->get_file_url($file)->out(false),
        ];
    }

    /**
     * Return the state of the source-selection UI of a context for the current user.
     *
     * @param \core\context $context Any Moodle context.
     * @return source_selection_overview The selectable sources, the saved selection, whether the current user may change it,
     *  the warning lengths of complete contents and whether the current user may manage the sources of the course.
     */
    public function get_selection_overview(\core\context $context): source_selection_overview {
        return new source_selection_overview(
            $this->get_grouped_sources_for_context($context->id),
            $this->get_selection($context->id),
            has_capability('local/ai_content:selectsources', $context),
            has_capability('local/ai_content:useglobalsources', \context_system::instance()),
            // Config values are strings.
            (int) get_config('local_ai_content', 'fullcontentwarnchars'),
            (int) get_config('local_ai_content', 'fullcontenttotalwarnchars'),
            $this->can_manage_sources($context),
        );
    }

    /**
     * Whether the current user may manage the sources of the course the context belongs to.
     *
     * @param \core\context $context Any Moodle context.
     * @return bool False outside of courses, on the front page or without the capability.
     */
    private function can_manage_sources(\core\context $context): bool {
        $coursecontext = $context->get_course_context(false);
        // Like the navigation link, the source management is not offered for the front page.
        return $coursecontext !== false && (int) $coursecontext->instanceid !== SITEID
            && has_capability('local/ai_content:managesources', $coursecontext);
    }

    /**
     * Return grouped selectable sources for the source-selection UI.
     *
     * The selectable sources are the module sources of the course the context belongs to, the document sources of the course
     * and the system context, and the sources of other courses already selected in the context (external sources). Only
     * sources passing {@see source_access::filter_usable()} are returned.
     *
     * The course activities are in the order of the course page. In course formats with sections, the course sections are
     * the sections containing at least one of the activities in course order, the activities reference them by section id.
     *
     * @param int $contextid Any Moodle context ID.
     * @return selectable_source_groups The grouped selectable sources.
     */
    public function get_grouped_sources_for_context(int $contextid): selectable_source_groups {
        global $USER;

        $context = \context_helper::instance_by_id($contextid);
        $coursecontext = $context->get_course_context(false);
        $userid = (int)$USER->id;
        $globaldocuments = $this->get_global_document_sources($userid);

        if ($coursecontext === false) {
            return $this->treebuilder->add_outdated_flags(new selectable_source_groups(globaldocuments: $globaldocuments));
        }

        $courseactivities = $this->get_course_activity_sources($coursecontext, $userid);
        $coursedocuments = $this->get_course_document_sources($coursecontext, $this->get_course_origin($coursecontext), $userid);

        $selectedsourceids = $this->selectionstore->get_sourceids_for_context($contextid);
        $externalsources = $this->get_selected_external_sources(
            $selectedsourceids,
            $coursecontext,
            array_merge($globaldocuments, $courseactivities->sources, $coursedocuments),
            $userid,
        );

        return $this->treebuilder->add_outdated_flags(new selectable_source_groups(
            $globaldocuments,
            $courseactivities->sources,
            $coursedocuments,
            $externalsources,
            $courseactivities->sections,
        ));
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
     * @param sort_order $sort The sort order, by "fullname" or "shortname".
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of courses per page.
     * @return array{courses: array<int, array{id:int,name:string,shortName:string}>, total: int} The courses of the page
     *     and the number of all matching courses.
     */
    public function search_importable_courses(int $contextid, string $search, sort_order $sort, int $page, int $pagesize): array {
        $context = \context_helper::instance_by_id($contextid);
        $coursecontext = $context->get_course_context(false);
        if ($coursecontext === false) {
            return ['courses' => [], 'total' => 0];
        }

        $search = trim($search);
        $searchall = $this->can_search_all_courses();
        if ($searchall) {
            // The core function search_courses() checks every matching course in PHP, far too expensive for all courses
            // of a large site. Users who may view all courses see almost every matching course, so the matches are
            // counted in SQL first.
            $matching = $this->count_matching_courses($search);
            if ($matching > self::MAX_LISTED_COURSES) {
                return ['courses' => [], 'total' => $matching];
            }
        }

        $criteria = ['search' => $search, 'limittoenrolled' => !$searchall];
        // The own course cannot be excluded in the query, so the courses are fetched from the start up to one course
        // behind the requested page and the page is cut out after removing the own course.
        $options = ['sort' => [$sort->field => $sort->descending ? -1 : 1], 'limit' => $page * $pagesize + 1];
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
     * Count the courses of the site matching the search term in one query, without checking any capability except for the
     * visibility of hidden courses.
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
        // Hidden courses are only counted for users who may see them site wide. Overrides in categories are ignored, the
        // number only asks the user to refine the search.
        if (!has_capability('moodle/course:viewhiddencourses', \context_system::instance())) {
            $conditions[] = 'c.visible = 1';
        }
        foreach (preg_split('/\s+/', $search, -1, PREG_SPLIT_NO_EMPTY) as $index => $term) {
            $conditions[] = $DB->sql_like($concat, ":term{$index}", false);
            $params["term{$index}"] = '%' . $DB->sql_like_escape($term) . '%';
        }

        return $DB->count_records_sql('SELECT COUNT(1) FROM {course} c WHERE ' . implode(' AND ', $conditions), $params);
    }

    /**
     * Return one page of the importable sources of one selected course.
     *
     * Without sort order the activities come first in the order of the course page, followed by the documents sorted by
     * name.
     *
     * @param int $contextid Any Moodle context ID.
     * @param int $sourcecourseid Course ID to load source options from.
     * @param ?sort_order $sort The sort order by "name", null for the order described above.
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of sources per page.
     * @return array{items: array[], total: int} The API representations of the sources of the page, see
     *     {@see selectable_source::to_array()}, and the number of all sources.
     */
    public function get_importable_sources_page(
        int $contextid,
        int $sourcecourseid,
        ?sort_order $sort,
        int $page,
        int $pagesize,
    ): array {
        $groups = $this->get_importable_sources_for_course($contextid, $sourcecourseid);
        $sources = [...$groups->courseactivities, ...$groups->coursedocuments];
        if ($sort !== null) {
            usort($sources, static fn(selectable_source $a, selectable_source $b): int => $sort->compare($a->name, $b->name));
        }

        return [
            'items' => array_map(
                static fn(selectable_source $source): array => $source->to_array(),
                array_slice($sources, ($page - 1) * $pagesize, $pagesize),
            ),
            'total' => count($sources),
        ];
    }

    /**
     * Return importable source options for one selected course.
     *
     * @param int $contextid Any Moodle context ID.
     * @param int $sourcecourseid Course ID to load source options from.
     * @return selectable_source_groups The selectable course activities (without sections, as the import list is flat) and
     *  course documents of the course.
     */
    public function get_importable_sources_for_course(int $contextid, int $sourcecourseid): selectable_source_groups {
        global $USER;

        $context = \context_helper::instance_by_id($contextid);
        $targetcoursecontext = $context->get_course_context(false);
        if ($targetcoursecontext === false || $sourcecourseid <= 0 || $sourcecourseid === (int)$targetcoursecontext->instanceid) {
            return new selectable_source_groups();
        }

        $sourcecoursecontext = \context_course::instance($sourcecourseid, MUST_EXIST);
        $this->accessguard->require_capability('local/ai_content:usesource', $sourcecoursecontext);
        $this->accessguard->require_course_access($sourcecoursecontext);

        $userid = (int)$USER->id;
        $modinfo = get_fast_modinfo($sourcecourseid, $userid);
        $origin = format_string($modinfo->get_course()->fullname, true, ['context' => $sourcecoursecontext]);

        return $this->treebuilder->add_outdated_flags(new selectable_source_groups(
            courseactivities: $this->get_module_entries($modinfo, $origin)->sources,
            coursedocuments: $this->get_course_document_sources($sourcecoursecontext, $origin, $userid),
        ));
    }

    /**
     * Return the selectable document sources of a course the user may use, sorted by name.
     *
     * @param \context_course $coursecontext The context of the course.
     * @param string $origin The formatted name of the course.
     * @param int $userid User ID.
     * @return selectable_source[] The source entries.
     */
    private function get_course_document_sources(\context_course $coursecontext, string $origin, int $userid): array {
        $documents = array_filter(
            source::get_records_by_contextids([$coursecontext->id]),
            static fn(source $source): bool => $source->get_sourcetype() !== source::TYPE_MODULE
        );

        $coursedocuments = [];
        foreach ($this->sourceaccess->filter_usable($documents, $userid) as $sourceid => $modes) {
            $coursedocuments[] = $this->treebuilder->build_entry($documents[$sourceid], $origin, $modes);
        }

        usort($coursedocuments, static fn(selectable_source $a, selectable_source $b): int => strcmp($a->name, $b->name));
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
     * Return global non-module sources the user may use.
     *
     * @param int $userid User ID.
     * @return selectable_source[] The source entries.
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
        foreach ($this->sourceaccess->filter_usable($sources, $userid) as $sourceid => $modes) {
            $result[] = $this->treebuilder->build_entry($sources[$sourceid], get_string('coresystem'), $modes);
        }

        usort($result, static fn(selectable_source $a, selectable_source $b): int => strcmp($a->name, $b->name));
        return $result;
    }

    /**
     * Return the selectable module sources of the current course in the order of the course page.
     *
     * @param \context_course $coursecontext The context of the course.
     * @param int $userid User ID.
     * @return course_activity_sources The source entries and the course sections containing them.
     */
    private function get_course_activity_sources(\context_course $coursecontext, int $userid): course_activity_sources {
        $course = get_course($coursecontext->instanceid);
        $modinfo = get_fast_modinfo($course, $userid);
        return $this->get_module_entries($modinfo, format_string($course->fullname, true, ['context' => $coursecontext]));
    }

    /**
     * Build the entries of the usable module sources of a course in the order of the course page.
     *
     * @param \core_course\modinfo $modinfo The course module info of the course for the current user.
     * @param string $origin The formatted name of the course.
     * @return course_activity_sources The source entries and the course sections containing them, see
     *  {@see source_selection_tree_builder::build_module_entries()}.
     */
    private function get_module_entries(\core_course\modinfo $modinfo, string $origin): course_activity_sources {
        $cms = $modinfo->get_cms();
        if (empty($cms)) {
            return new course_activity_sources();
        }

        $modulesources = source::get_records_by_cmids(array_keys($cms));
        $sourcebycmid = [];
        foreach ($modulesources as $modulesource) {
            $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
        }
        $modes = $this->sourceaccess->filter_usable($modulesources, $modinfo->get_user_id());
        return $this->treebuilder->build_module_entries($modinfo, $origin, $sourcebycmid, $modes);
    }

    /**
     * Resolve currently selected foreign sources to show in the "external sources" section.
     *
     * @param int[] $selectedsourceids Ids of the sources selected in the context.
     * @param \context_course $coursecontext The context of the current course.
     * @param selectable_source[] $localsources The entries of the sources already listed as global documents or sources of
     *  the course.
     * @param int $userid User ID.
     * @return selectable_source[] The entries of the selected sources from other courses, sorted by name.
     */
    private function get_selected_external_sources(
        array $selectedsourceids,
        \context_course $coursecontext,
        array $localsources,
        int $userid,
    ): array {
        $localids = [];
        foreach ($localsources as $localsource) {
            $localids[$localsource->id] = true;
        }

        $candidates = array_diff_key(source::get_records_by_ids($selectedsourceids), $localids);
        $modes = $this->sourceaccess->filter_usable($candidates, $userid);
        $accessible = array_intersect_key($candidates, $modes);

        $courseidbycmid = source::get_module_courseids($accessible);
        \context_helper::preload_contexts_by_id(
            array_unique(array_map(static fn(source $source): int => $source->get_contextid(), $accessible))
        );
        $originlabels = $this->treebuilder->get_origin_labels($accessible);

        $externalsources = [];
        foreach ($accessible as $selectedsource) {
            if (!$this->is_external_to_course($selectedsource, $coursecontext, $courseidbycmid)) {
                continue;
            }
            $cmid = $selectedsource->get_cmid();
            // Accessible module sources have a course module.
            $modulerow = $selectedsource->get_sourcetype() === source::TYPE_MODULE
                ? $this->coursestructure->build_module_row(get_fast_modinfo($courseidbycmid[$cmid])->get_cm($cmid))
                : null;
            $externalsources[] = $this->treebuilder->build_entry(
                $selectedsource,
                $originlabels[$selectedsource->get_id()],
                $modes[$selectedsource->get_id()],
                $modulerow
            );
        }

        usort($externalsources, static fn(selectable_source $a, selectable_source $b): int => strcmp($a->name, $b->name));
        return $externalsources;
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
     * Return the currently saved selection of a context.
     *
     * @param int $contextid The Moodle context ID.
     * @return source_selection The saved selection, empty if nothing is saved.
     */
    public function get_selection(int $contextid): source_selection {
        return new source_selection($this->selectionstore->get_modes_for_context($contextid));
    }

    /**
     * Parse a selection as submitted by the source selector: a list of ['id' => source id, 'mode' => selection mode].
     *
     * This is the single validation of submitted selections, used by the REST API and the form element.
     *
     * @param mixed $selectedsources The submitted selection, e.g. decoded from JSON; null if it is missing.
     * @return array<int, string> The requested selection mode (source_selection_store::MODE_*) indexed by source id.
     * @throws validation_failed_exception If the selection is missing or malformed or contains an unknown mode.
     */
    public function parse_selection(mixed $selectedsources): array {
        if ($selectedsources === null) {
            throw new validation_failed_exception('selectedSources', validation_failed_exception::CODE_REQUIRED);
        }
        if (!is_array($selectedsources) || !array_is_list($selectedsources)) {
            throw new validation_failed_exception('selectedSources', validation_failed_exception::CODE_INVALID);
        }

        $requestedmodes = [];
        foreach ($selectedsources as $selectedsource) {
            if (!is_array($selectedsource)) {
                throw new validation_failed_exception('selectedSources', validation_failed_exception::CODE_INVALID);
            }
            foreach (['id', 'mode'] as $field) {
                if (!isset($selectedsource[$field])) {
                    throw new validation_failed_exception('selectedSources.' . $field, validation_failed_exception::CODE_REQUIRED);
                }
            }
            if (!is_int($selectedsource['id']) || $selectedsource['id'] <= 0) {
                throw new validation_failed_exception('selectedSources.id', validation_failed_exception::CODE_INVALID);
            }
            if (selection_mode::tryFrom((string) $selectedsource['mode']) === null) {
                throw new validation_failed_exception('selectedSources.mode', validation_failed_exception::CODE_INVALID);
            }
            $requestedmodes[$selectedsource['id']] = (string) $selectedsource['mode'];
        }
        return $requestedmodes;
    }

    /**
     * Save (replace) the selection of a context for the current user.
     *
     * This is the single entry point storing selections, used by the REST API and the public API
     * {@see \local_ai_content\context_sources::save_selection()}. The current user has to be able to use the sources of the
     * context and to change its selection. Sources which do not exist, are not accessible for the current user or cannot be
     * selected with the requested mode are dropped.
     *
     * @param \core\context $context The context of the selection.
     * @param array<int, string> $requestedmodes The requested selection mode (source_selection_store::MODE_*) indexed by
     *  local_ai_content_sources record ID, see {@see self::parse_selection()}.
     * @return source_selection The selection which has actually been stored.
     * @throws validation_failed_exception If a requested mode is unknown.
     */
    public function save_selection(\core\context $context, array $requestedmodes): source_selection {
        global $USER;

        $this->accessguard->require_select_access($context);

        foreach ($requestedmodes as $mode) {
            if (!in_array($mode, [source_selection_store::MODE_SEARCH, source_selection_store::MODE_FULL], true)) {
                throw new validation_failed_exception('selectedSources.mode', validation_failed_exception::CODE_INVALID);
            }
        }
        $sources = source::get_records_by_ids(array_keys($requestedmodes));
        $requestedmodes = array_intersect_key($requestedmodes, $sources);
        $modes = array_intersect_key(
            $requestedmodes,
            $this->sourceaccess->filter_usable($sources, (int)$USER->id, $requestedmodes)
        );

        $this->selectionstore->set_selection_for_context($context->id, $modes);
        return new source_selection($modes);
    }
}
