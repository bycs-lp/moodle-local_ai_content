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
 * Collects the source references and the unavailable sources of one RAG request and builds the {@see rag_result}.
 *
 * Holds the state of one request, so a new instance is created for every request instead of obtaining it via dependency
 * injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class rag_result_builder {
    /** @var source_reference[] The references of the used sources in the order of their use, without duplicates. */
    private array $references = [];

    /** @var array[] The unavailable sources in the format of {@see rag_result::get_unavailable_sources()}. */
    private array $unavailablesources = [];

    /**
     * Adds the reference of a source whose complete content has been used.
     *
     * @param int $sourceid the id of the source
     * @param string $title the title of the source
     * @param string $url the link to the source, empty if the source has no link
     */
    public function add_included_source(int $sourceid, string $title, string $url): void {
        $this->add_reference(new source_reference($sourceid, $title, $url, '', true));
    }

    /**
     * Adds the reference of a retrieved chunk.
     *
     * Combines the source-level citation with the vector-level locator and deep link carried on the match itself. A chunk
     * whose source has no usable title gets no reference.
     *
     * @param vector_record $match the query match
     * @param ?source $source the source of the match, null if it does not exist anymore
     * @return string the title of the source as shown in the reference, empty if the chunk has no reference
     */
    public function add_match(vector_record $match, ?source $source): string {
        $citation = $source !== null ? $source->get_effective_citation() : source_citation::create();

        $title = trim((string)$citation->get_title());
        if ($title === '' && $source !== null && (string)$source->get_name() !== '') {
            $title = (string)$source->get_name();
        }
        if ($title === '') {
            return '';
        }

        // A per-chunk deep link takes precedence over the source-level canonical URL.
        $chunkurl = self::get_payload_string($match, rag_manager::PAYLOAD_URL);
        $url = $chunkurl !== '' ? $chunkurl : $citation->get_url();
        $this->add_reference(new source_reference(
            $match->get_documentid(),
            $title,
            $url,
            self::get_payload_string($match, rag_manager::PAYLOAD_LOCATOR)
        ));
        return $title;
    }

    /**
     * Adds a selected source which could not be used.
     *
     * @param int $sourceid the id of the source
     * @param string $name the name of the source shown to the user
     * @param string $reason one of the rag_result::UNAVAILABLE_* constants
     */
    public function add_unavailable(int $sourceid, string $name, string $reason): void {
        $this->unavailablesources[] = ['sourceid' => $sourceid, 'name' => $name, 'reason' => $reason];
    }

    /**
     * Builds the RAG result of the collected references and unavailable sources.
     *
     * @param string $retrievedtext the tagged excerpts, empty if nothing has been retrieved
     * @param string $includedtext the tagged complete contents, empty if no source has been included completely
     * @return rag_result the RAG result
     */
    public function build(string $retrievedtext, string $includedtext): rag_result {
        return new rag_result($retrievedtext, array_values($this->references), $this->unavailablesources, $includedtext);
    }

    /**
     * Adds a source reference unless the same reference has already been added.
     *
     * @param source_reference $reference the reference
     */
    private function add_reference(source_reference $reference): void {
        $key = implode('|', [
            $reference->get_sourceid(),
            $reference->get_title(),
            $reference->get_url(),
            $reference->get_locator(),
        ]);
        if (!array_key_exists($key, $this->references)) {
            $this->references[$key] = $reference;
        }
    }

    /**
     * Returns a string value from the payload of a match.
     *
     * @param vector_record $match the query match
     * @param string $key the payload key
     * @return string the value, empty if the payload does not contain it
     */
    private static function get_payload_string(vector_record $match, string $key): string {
        // Locator and url are optional payload values, mainly provided by vectors of external sources.
        return (string) ($match->get_metadata()[$key] ?? '');
    }
}
