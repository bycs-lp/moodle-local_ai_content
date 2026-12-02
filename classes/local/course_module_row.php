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
 * Immutable display data of a course module listed in the source UIs (source selection and source management).
 *
 * Built by {@see course_structure::build_module_row()}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class course_module_row {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var int The course module id. */
        public readonly int $cmid,
        /** @var string The module type, e.g. 'page'. */
        public readonly string $modname,
        /** @var string The human-readable name of the module type. */
        public readonly string $typename,
        /** @var string The formatted name of the course module. */
        public readonly string $name,
        /** @var string The url of the activity icon. */
        public readonly string $iconurl,
        /** @var ?string The url of the view page, null for modules without view page (e.g. text and media areas). */
        public readonly ?string $url,
        /** @var ?int The id of the course section in a course format with sections, null otherwise. */
        public readonly ?int $sectionid,
    ) {
    }

    /**
     * Export to the API representation.
     *
     * @return array{cmId: int, modName: string, modDisplayName: string, iconUrl: string, name: string, url: ?string,
     *  sectionId: ?int} The course module.
     */
    public function to_array(): array {
        return [
            'cmId' => $this->cmid,
            'modName' => $this->modname,
            'modDisplayName' => $this->typename,
            'iconUrl' => $this->iconurl,
            'name' => $this->name,
            'url' => $this->url,
            'sectionId' => $this->sectionid,
        ];
    }
}
