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
 * Builder of the entries and the section tree of the source-selection UI.
 *
 * Only builds the entries ({@see selectable_source}) of sources already found selectable and accessible by
 * {@see source_selection_service}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection_tree_builder {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var embedding_model_resolver Resolver of the embedding model of the current user. */
        private readonly embedding_model_resolver $modelresolver,
        /** @var course_structure Reader of the course structure. */
        private readonly course_structure $coursestructure,
    ) {
    }

    /**
     * Build the entries of the selectable module sources of a course in the order of the course page.
     *
     * Activities of delegated sections (e.g. subsections) are listed after the module delegating the section, as part of
     * the section listed on the course page.
     *
     * @param \core_course\modinfo $modinfo The course module info of the course for the current user.
     * @param string $origin The formatted name of the course.
     * @param array<int, source> $sourcebycmid The module sources of the course indexed by course module id.
     * @param array<int, string[]> $modes The selection modes of the sources indexed by source id, empty for sources which
     *  cannot be selected.
     * @return course_activity_sources The source entries and, if the course format uses sections, the sections containing
     *  at least one entry.
     */
    public function build_module_entries(
        \core_course\modinfo $modinfo,
        string $origin,
        array $sourcebycmid,
        array $modes,
    ): course_activity_sources {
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
                $entries[] = $this->build_entry(
                    $modulesource,
                    format_string($cm->name, true, ['context' => $cm->context]),
                    $origin,
                    $modes[$modulesource->get_id()],
                    $cm,
                    $usessections ? $section['id'] : null
                );
                $sectionhasentries = true;
            }
            if ($usessections && $sectionhasentries) {
                $sections[] = new selectable_source_section($section['id'], $section['name']);
            }
        }
        return new course_activity_sources($entries, $sections);
    }

    /**
     * Build the entry of a source for the source-selection UI.
     *
     * @param source $source The source.
     * @param string $name The formatted display name.
     * @param string $origin The formatted name of the course or system the source belongs to.
     * @param string[] $modes The selection modes of the source, see {@see source_selection_service::get_selectable_modes()}.
     * @param ?\core_course\cm_info $cm The course module of a module source, null for other sources.
     * @param ?int $sectionid The id of the course section of an activity in a course format with sections, null otherwise.
     * @return selectable_source The entry.
     */
    public function build_entry(
        source $source,
        string $name,
        string $origin,
        array $modes,
        ?\core_course\cm_info $cm = null,
        ?int $sectionid = null,
    ): selectable_source {
        $typename = match ($source->get_sourcetype()) {
            source::TYPE_MODULE => $cm !== null ? $this->get_module_type_name($cm->modname) : '',
            source::TYPE_DOCUMENT => get_string('sourcetype_document', 'local_ai_content'),
            default => get_string('sourcetype_external', 'local_ai_content'),
        };
        return new selectable_source(
            $source->get_id(),
            $source->get_cmid(),
            $name,
            $source->get_sourcetype(),
            $typename,
            $cm !== null ? $cm->get_icon_url()->out(false) : '',
            $origin,
            $modes,
            $source->get_contentlength(),
            $sectionid,
        );
    }

    /**
     * Set the flag "outdated" of grouped source entries.
     *
     * A source is outdated if its index for the embedding model of the current user is outdated, as this is the index
     * searched on retrieval.
     *
     * @param selectable_source_groups $groups The grouped source entries.
     * @return selectable_source_groups The groups with the flag set on every entry.
     */
    public function add_outdated_flags(selectable_source_groups $groups): selectable_source_groups {
        $model = $this->modelresolver->get_current_model();
        // Without an embedding model the user cannot search any source, so nothing is outdated for them.
        if ($model === null) {
            return $groups;
        }
        $sourceids = array_map(static fn(selectable_source $entry): int => $entry->id, $groups->get_sources());
        $indexes = model_index::get_for_sources($sourceids);

        return $groups->map_sources(static fn(selectable_source $entry): selectable_source => $entry->with_outdated(
            ($indexes[$entry->id][$model] ?? null)?->get_status() === model_index::STATUS_OUTDATED
        ));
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
    public function get_origin_labels(array $sources): array {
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
     * Return the human-readable name of an activity type.
     *
     * @param string $modname The module type, e.g. 'page'.
     * @return string The name of the activity type.
     */
    private function get_module_type_name(string $modname): string {
        return get_string('modulename', 'mod_' . $modname);
    }
}
