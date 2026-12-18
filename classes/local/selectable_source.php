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
 * Immutable entry of a selectable source in the source-selection UI.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class selectable_source {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var int The local_ai_content_sources record id. */
        public readonly int $id,
        /** @var ?int The course module id of module sources, null otherwise. */
        public readonly ?int $cmid,
        /** @var string The formatted display name. */
        public readonly string $name,
        /** @var string One of the source::TYPE_* constants. */
        public readonly string $sourcetype,
        /** @var string The human-readable type of the source (activity type for module sources). */
        public readonly string $typename,
        /** @var string The url of the activity icon for module sources, empty otherwise. */
        public readonly string $iconurl,
        /** @var string The formatted name of the course or system the source belongs to. */
        public readonly string $origin,
        /** @var string[] The selection modes (source_selection_store::MODE_*) the source can be selected with. */
        public readonly array $modes,
        /** @var ?int The number of characters of the content, null if unknown. */
        public readonly ?int $contentlength,
        /** @var string The plain text description of the source, empty if it has none. */
        public readonly string $description,
        /** @var ?string The url of the view page of the activity of module sources, null for other sources. */
        public readonly ?string $url,
        /** @var ?int The id of the course section of activities in a course format with sections, null otherwise. */
        public readonly ?int $sectionid = null,
        /** @var bool Whether the index for the embedding model of the current user is outdated. */
        public readonly bool $outdated = false,
    ) {
    }

    /**
     * Return a copy of the entry with another outdated flag.
     *
     * @param bool $outdated Whether the index for the embedding model of the current user is outdated.
     * @return self The copy.
     */
    public function with_outdated(bool $outdated): self {
        return new self(
            $this->id,
            $this->cmid,
            $this->name,
            $this->sourcetype,
            $this->typename,
            $this->iconurl,
            $this->origin,
            $this->modes,
            $this->contentlength,
            $this->description,
            $this->url,
            $this->sectionid,
            $outdated,
        );
    }

    /**
     * Export to the API representation.
     *
     * @return array The entry with the camelCase keys id, cmId, name, sourceType, typeName, iconUrl, origin, modes,
     *  contentLength, description, url, sectionId and outdated.
     */
    public function to_array(): array {
        return [
            'id' => $this->id,
            'cmId' => $this->cmid,
            'name' => $this->name,
            'sourceType' => $this->sourcetype,
            'typeName' => $this->typename,
            'iconUrl' => $this->iconurl,
            'origin' => $this->origin,
            'modes' => $this->modes,
            'contentLength' => $this->contentlength,
            'description' => $this->description,
            'url' => $this->url,
            'sectionId' => $this->sectionid,
            'outdated' => $this->outdated,
        ];
    }
}
