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
 * Decides which RAG sources a user may use.
 *
 * A source is usable if it is selectable (see {@see self::filter_usable()}) and the user is actually allowed to retrieve
 * from it, so that a similarity search can be restricted to permitted sources by their record id alone (the vector store
 * payload no longer carries a context id). Access is decided per source type:
 *  - Module sources: the user must be able to access the course of the activity and hold local/ai_content:usesource
 *    there, the related activity must be visible to the user (respecting availability restrictions and section
 *    visibility) and the user must hold the activity's view capability where the module defines one.
 *  - Document and external sources: the user must hold the local/ai_content:usesource capability in the context
 *    the source is attached to and be able to access its course, or local/ai_content:useglobalsources for global
 *    sources (system context).
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_access {
    /**
     * Filters sources down to those the given user may use: selectable and accessible for the user.
     *
     * A source is selectable if it can be selected with at least one selection mode or, if requested modes are given, with
     * its requested mode (see {@see get_selectable_modes()}). The data needed for the checks is loaded for all sources at
     * once. All callers deciding which sources may be listed, selected or retrieved from use this method.
     *
     * @param source[] $sources the sources to check
     * @param ?int $userid the user to check access for, or null for the current user
     * @param ?array<int, string> $requestedmodes the requested selection mode (source_selection_store::MODE_*) of every
     *  source indexed by source id, null to accept any selection mode
     * @return array<int, string[]> the selection modes of the usable sources indexed by source id, in the order of $sources
     */
    public function filter_usable(array $sources, ?int $userid = null, ?array $requestedmodes = null): array {
        $selectablemodes = $this->get_selectable_modes($sources);
        $selectable = array_filter($sources, static fn(source $source): bool => $requestedmodes === null
            ? $selectablemodes[$source->get_id()] !== []
            : in_array($requestedmodes[$source->get_id()], $selectablemodes[$source->get_id()], true));

        $usable = [];
        foreach ($this->filter_accessible_sources($selectable, $userid) as $source) {
            $usable[$source->get_id()] = $selectablemodes[$source->get_id()];
        }
        return $usable;
    }

    /**
     * Return the selection modes several sources can be selected with.
     *
     * Only enabled (shared) sources can be selected. The complete content can be added for Moodle sources (module/document),
     * which have content of their own. Searching needs retrievable vectors: Moodle sources once they have been indexed with
     * at least one embedding model, external sources always as their vectors are managed outside of Moodle. Whether a source
     * can be searched with the embedding model of a user is only decided on retrieval. Whether the sources are indexed is
     * read with one query for all sources.
     *
     * @param source[] $sources the sources
     * @return array<int, string[]> the selection modes (source_selection_store::MODE_*) indexed by source id, empty for
     *  sources which cannot be selected
     */
    private function get_selectable_modes(array $sources): array {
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
     * Filters sources down to those the given user is allowed to retrieve from.
     *
     * The data needed for the checks (courses of the course modules, contexts) is loaded for all sources at once.
     *
     * @param source[] $sources the sources to check
     * @param ?int $userid the user to check access for, or null for the current user
     * @return source[] the sources the user may retrieve from, with their keys preserved
     */
    private function filter_accessible_sources(array $sources, ?int $userid): array {
        global $USER;

        $userid = $userid ?? (int) $USER->id;
        $courseidbycmid = source::get_module_courseids($sources);
        $contextids = [];
        foreach ($sources as $source) {
            if ($source->get_sourcetype() !== source::TYPE_MODULE) {
                $contextids[] = $source->get_contextid();
            }
        }
        \context_helper::preload_contexts_by_id(array_unique($contextids));

        return array_filter($sources, fn(source $source): bool => $source->get_sourcetype() === source::TYPE_MODULE
            ? $this->user_can_access_module_source($source, $courseidbycmid[$source->get_cmid()] ?? null, $userid)
            : $this->user_can_access_context_source($source, $userid));
    }

    /**
     * Whether the user may retrieve from a module source.
     *
     * The user must be able to access the course of the activity and hold local/ai_content:usesource there, because the
     * visibility of the activity does not cover course access: the view capabilities of many modules are granted to all
     * authenticated users. The related activity must be visible to the user (which already accounts for availability
     * restrictions and section visibility) and, where the module defines a view capability, the user must hold it.
     *
     * @param source $source the module source to check
     * @param ?int $courseid the course of the course module, null if the course module does not exist
     * @param int $userid the user to check access for
     * @return bool true if the user may retrieve from the module source
     */
    protected function user_can_access_module_source(source $source, ?int $courseid, int $userid): bool {
        if ($courseid === null) {
            return false;
        }
        $modinfo = get_fast_modinfo($courseid, $userid);
        if (!$this->user_can_use_course($modinfo->get_course(), $userid)) {
            return false;
        }
        $cminfo = $modinfo->get_cm($source->get_cmid());
        // The uservisible flag respects section visibility and availability restrictions for this user.
        if (!$cminfo->uservisible) {
            return false;
        }
        // Additionally require the activity's view capability, but only for modules that define one.
        $viewcapability = 'mod/' . $cminfo->modname . ':view';
        if (
            get_capability_info($viewcapability) !== null
                && !has_capability($viewcapability, $cminfo->context, $userid)
        ) {
            return false;
        }
        return true;
    }

    /**
     * Whether the user may retrieve from a non-module source in the context it is attached to.
     *
     * Global sources (system context) require local/ai_content:useglobalsources, all others local/ai_content:usesource.
     * Sources inside a course additionally require course access, because the capability can also be granted by a role
     * assigned in a parent context (e.g. a course category) without enrolment or regardless of the course visibility.
     *
     * @param source $source the document or external source to check
     * @param int $userid the user to check access for
     * @return bool true if the user may retrieve from the source
     */
    protected function user_can_access_context_source(source $source, int $userid): bool {
        try {
            $context = \context_helper::instance_by_id($source->get_contextid());
        } catch (\moodle_exception $e) {
            return false;
        }
        if ($context->contextlevel === CONTEXT_SYSTEM) {
            return has_capability('local/ai_content:useglobalsources', $context, $userid);
        }
        $coursecontext = $context->get_course_context(false);
        if ($coursecontext !== false && !can_access_course(get_course($coursecontext->instanceid), $userid)) {
            return false;
        }
        return has_capability('local/ai_content:usesource', $context, $userid);
    }

    /**
     * Whether the user may use the sources of a course: course access (enrolment, guest access or viewing capability,
     * respecting the course visibility) and local/ai_content:usesource in the course context.
     *
     * @param \stdClass $course the course
     * @param int $userid the user to check access for
     * @return bool true if the user may use the sources of the course
     */
    protected function user_can_use_course(\stdClass $course, int $userid): bool {
        return has_capability('local/ai_content:usesource', \context_course::instance($course->id), $userid)
            && can_access_course($course, $userid);
    }
}
