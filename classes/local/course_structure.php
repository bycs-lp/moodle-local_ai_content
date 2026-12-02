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
 * Reads the structure of a course as shown on the course page and builds the rows of its course modules, so all source UIs
 * list activities in the same order and with the same display data.
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class course_structure {
    /**
     * Return the rows of the course modules of a course passing a filter in course page order, with their sections.
     *
     * Course modules of delegated sections (e.g. subsections) follow the module delegating the section, as part of the
     * section listed on the course page.
     *
     * @param \core_course\modinfo $modinfo The course module info of the course.
     * @param callable(\core_course\cm_info): bool $filter Whether a course module is listed.
     * @return course_module_rows The rows and, if the course format uses sections, the sections containing at least one row.
     */
    public function get_module_rows(\core_course\modinfo $modinfo, callable $filter): course_module_rows {
        $format = course_get_format($modinfo->get_course());
        $usessections = $format->uses_sections();
        $rows = [];
        $sections = [];
        foreach ($modinfo->get_listed_section_info_all() as $section) {
            $sectionhasrows = false;
            foreach ($this->get_section_cms($section) as $cm) {
                if (!$filter($cm)) {
                    continue;
                }
                $rows[] = $this->build_module_row($cm, $usessections ? (int) $section->id : null);
                $sectionhasrows = true;
            }
            if ($usessections && $sectionhasrows) {
                $sections[] = new course_section_row((int) $section->id, $format->get_section_name($section));
            }
        }
        return new course_module_rows($rows, $sections);
    }

    /**
     * Build the row of a single course module.
     *
     * @param \core_course\cm_info $cm The course module.
     * @param ?int $sectionid The id of the course section in a course format with sections, null otherwise.
     * @return course_module_row The row.
     */
    public function build_module_row(\core_course\cm_info $cm, ?int $sectionid = null): course_module_row {
        return new course_module_row(
            (int) $cm->id,
            $cm->modname,
            $this->get_module_type_name($cm->modname),
            format_string($cm->name, true, ['context' => $cm->context]),
            $cm->get_icon_url()->out(false),
            $cm->url?->out(false),
            $sectionid,
        );
    }

    /**
     * Return the course modules of a section in course page order, including the modules of delegated sections.
     *
     * @param \core_course\section_info $section The section.
     * @return \core_course\cm_info[] The course modules.
     */
    private function get_section_cms(\core_course\section_info $section): array {
        $cms = [];
        foreach ($section->get_sequence_cm_infos() as $cm) {
            $cms[] = $cm;
            $delegatedsection = $cm->get_delegated_section_info();
            if ($delegatedsection !== null) {
                array_push($cms, ...$this->get_section_cms($delegatedsection));
            }
        }
        return $cms;
    }

    /**
     * Return the human-readable name of a module type.
     *
     * @param string $modname The module type, e.g. 'page'.
     * @return string The localized name, the module type itself if the module has no name string.
     */
    private function get_module_type_name(string $modname): string {
        if (get_string_manager()->string_exists('modulename', 'mod_' . $modname)) {
            return get_string('modulename', 'mod_' . $modname);
        }
        return $modname;
    }
}
