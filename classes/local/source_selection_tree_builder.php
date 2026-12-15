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
 * Only builds the entries ({@see selectable_source}) of sources already found usable by {@see source_access::filter_usable()}.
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
     * Build the entries of the usable module sources of a course in the order of the course page.
     *
     * @param \core_course\modinfo $modinfo The course module info of the course for the current user.
     * @param string $origin The formatted name of the course.
     * @param array<int, source> $sourcebycmid The module sources of the course indexed by course module id.
     * @param array<int, string[]> $modes The selection modes of the usable sources indexed by source id, see
     *  {@see source_access::filter_usable()}. Sources without modes are not listed.
     * @return course_activity_sources The source entries and, if the course format uses sections, the sections containing
     *  at least one entry.
     */
    public function build_module_entries(
        \core_course\modinfo $modinfo,
        string $origin,
        array $sourcebycmid,
        array $modes,
    ): course_activity_sources {
        $modulerows = $this->coursestructure->get_module_rows(
            $modinfo,
            static fn(\core_course\cm_info $cm): bool => isset($sourcebycmid[$cm->id], $modes[$sourcebycmid[$cm->id]->get_id()])
        );
        $entries = [];
        foreach ($modulerows->rows as $row) {
            $modulesource = $sourcebycmid[$row->cmid];
            $entries[] = $this->build_entry($modulesource, $origin, $modes[$modulesource->get_id()], $row);
        }
        return new course_activity_sources($entries, $modulerows->sections);
    }

    /**
     * Build the entry of a source for the source-selection UI.
     *
     * @param source $source The source.
     * @param string $origin The formatted name of the course or system the source belongs to.
     * @param string[] $modes The selection modes of the source, see {@see source_access::filter_usable()}.
     * @param ?course_module_row $modulerow The row of the course module of a module source, null for other sources.
     * @return selectable_source The entry.
     */
    public function build_entry(
        source $source,
        string $origin,
        array $modes,
        ?course_module_row $modulerow = null,
    ): selectable_source {
        $typename = match ($source->get_sourcetype()) {
            source::TYPE_MODULE => $modulerow !== null ? $modulerow->typename : '',
            source::TYPE_DOCUMENT => get_string('sourcetype_document', 'local_ai_content'),
            default => get_string('sourcetype_external', 'local_ai_content'),
        };
        return new selectable_source(
            $source->get_id(),
            $source->get_cmid(),
            $modulerow !== null ? $modulerow->name : (string) $source->get_name(),
            $source->get_sourcetype(),
            $typename,
            $modulerow !== null ? $modulerow->iconurl : '',
            $origin,
            $modes,
            $source->get_contentlength(),
            (string) $source->get_description(),
            $modulerow?->url,
            $modulerow?->sectionid,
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
}
