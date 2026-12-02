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
 * Immutable selectable sources of the source-selection UI, grouped by where they come from.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class selectable_source_groups {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var selectable_source[] The document sources of the system context. */
        public readonly array $globaldocuments = [],
        /** @var selectable_source[] The module sources of the course in the order of the course page. */
        public readonly array $courseactivities = [],
        /** @var selectable_source[] The document sources of the course. */
        public readonly array $coursedocuments = [],
        /** @var selectable_source[] The selected sources of other courses. */
        public readonly array $externalsources = [],
        /** @var selectable_source_section[] The sections containing the course activities, empty without sections. */
        public readonly array $coursesections = [],
    ) {
    }

    /**
     * Return the entries of all groups.
     *
     * @return selectable_source[] The entries.
     */
    public function get_sources(): array {
        return array_merge($this->globaldocuments, $this->courseactivities, $this->coursedocuments, $this->externalsources);
    }

    /**
     * Return a copy with every entry replaced by the result of a callback.
     *
     * @param callable $callback Callback receiving a selectable_source and returning the replacing selectable_source.
     * @return self The copy.
     */
    public function map_sources(callable $callback): self {
        return new self(
            array_map($callback, $this->globaldocuments),
            array_map($callback, $this->courseactivities),
            array_map($callback, $this->coursedocuments),
            array_map($callback, $this->externalsources),
            $this->coursesections,
        );
    }

    /**
     * Export to the API representation.
     *
     * @return array{globalDocuments: array[], courseActivities: array[], courseDocuments: array[], externalSources: array[],
     *  courseSections: array[]} The groups with the entries in the format of {@see selectable_source::to_array()} and the
     *  sections in the format of {@see selectable_source_section::to_array()}.
     */
    public function to_array(): array {
        $export = static fn(selectable_source $source): array => $source->to_array();
        return [
            'globalDocuments' => array_map($export, $this->globaldocuments),
            'courseActivities' => array_map($export, $this->courseactivities),
            'courseDocuments' => array_map($export, $this->coursedocuments),
            'externalSources' => array_map($export, $this->externalsources),
            'courseSections' => array_map(
                static fn(selectable_source_section $section): array => $section->to_array(),
                $this->coursesections
            ),
        ];
    }
}
