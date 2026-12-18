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

use local_ai_manager\local\vector_record;

/**
 * Value object of the vector-level payload of a chunk stored in the vector store.
 *
 * Defines the contract of the metadata of a {@see vector_record} between the indexer writing it and the readers using it
 * (retrieval, prompt formatting, source references, document preview). The source-level metadata is stored in
 * {@see source_citation} instead.
 *
 * Vectors of external sources are written outside of Moodle, so every value may be missing when reading.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class chunk_payload {
    /** @var string Payload key of the 1-based index of the chunk within its source. */
    private const KEY_CHUNK = 'chunk';

    /** @var string Payload key of the number of chunks of the source. */
    private const KEY_MAXCHUNKS = 'maxchunks';

    /** @var string Payload key of the locator of the chunk (e.g. a page number or media timestamp). */
    private const KEY_LOCATOR = 'locator';

    /** @var string Payload key of the deep link to the chunk. */
    private const KEY_URL = 'url';

    /**
     * Constructor.
     */
    public function __construct(
        /** @var int The 1-based index of the chunk within its source, 0 if unknown. */
        private readonly int $chunk,
        /** @var int The number of chunks of the source, 0 if unknown. */
        private readonly int $maxchunks,
        /** @var string The locator of the chunk interpreted by {@see source_citation::get_locatortype()}, empty if unknown. */
        private readonly string $locator = '',
        /** @var string The deep link to the chunk, empty if the chunk has no own link. */
        private readonly string $url = '',
    ) {
    }

    /**
     * Reads the payload from the metadata of a vector record.
     *
     * @param vector_record $record The vector record read from the vector store.
     * @return self The payload of the record.
     */
    public static function from_record(vector_record $record): self {
        // Vectors of external sources are written outside of Moodle and may lack any of the values.
        $metadata = $record->get_metadata();
        return new self(
            (int) ($metadata[self::KEY_CHUNK] ?? 0),
            (int) ($metadata[self::KEY_MAXCHUNKS] ?? 0),
            (string) ($metadata[self::KEY_LOCATOR] ?? ''),
            // The deep link is shown in the UI, so invalid URLs (e.g. javascript:) of external vectors are dropped.
            clean_param((string) ($metadata[self::KEY_URL] ?? ''), PARAM_URL),
        );
    }

    /**
     * Returns the metadata to store with the vector record of the chunk.
     *
     * Empty locator and url are not stored.
     *
     * @return array The payload values indexed by payload key.
     */
    public function to_metadata(): array {
        $metadata = [self::KEY_CHUNK => $this->chunk, self::KEY_MAXCHUNKS => $this->maxchunks];
        if ($this->locator !== '') {
            $metadata[self::KEY_LOCATOR] = $this->locator;
        }
        if ($this->url !== '') {
            $metadata[self::KEY_URL] = $this->url;
        }
        return $metadata;
    }

    /**
     * Returns the filter to read the given chunks of a document from the vector store.
     *
     * @param int[] $chunks The 1-based indexes of the chunks.
     * @return array The filter for {@see \local_ai_manager\base_vecstore::get_document()}.
     */
    public static function chunk_filter(array $chunks): array {
        return [self::KEY_CHUNK => $chunks];
    }

    /**
     * Returns the index of the chunk within its source.
     *
     * @return int The 1-based index of the chunk, 0 if unknown.
     */
    public function get_chunk(): int {
        return $this->chunk;
    }

    /**
     * Returns the number of chunks of the source.
     *
     * @return int The number of chunks, 0 if unknown.
     */
    public function get_maxchunks(): int {
        return $this->maxchunks;
    }

    /**
     * Returns the locator of the chunk.
     *
     * @return string The locator (e.g. a page number or media timestamp), empty if unknown.
     */
    public function get_locator(): string {
        return $this->locator;
    }

    /**
     * Returns the deep link to the chunk.
     *
     * @return string The deep link, empty if the chunk has no own link.
     */
    public function get_url(): string {
        return $this->url;
    }
}
