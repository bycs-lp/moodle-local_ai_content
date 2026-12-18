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
 * Immutable indexing state of a source for one embedding model, part of {@see index_state}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class model_index_state {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var string The name of the embedding model. */
        public readonly string $model,
        /** @var string One of the model_index::STATUS_* values. */
        public readonly string $status,
        /** @var int Timestamp of the last successful indexing run, 0 if never indexed. */
        public readonly int $lastindexed,
    ) {
    }

    /**
     * Build the state of an index.
     *
     * @param model_index $index The index of the embedding model.
     * @return self The state.
     */
    public static function from_index(model_index $index): self {
        return new self($index->get_embeddingmodel(), $index->get_status(), $index->get_lastindexed());
    }

    /**
     * Export to the API representation.
     *
     * @return array{model: string, status: string, statusLabel: string, lastIndexedAt: ?string, lastIndexedLabel: ?string}
     *     The state.
     */
    public function to_array(): array {
        return [
            'model' => $this->model,
            'status' => $this->status,
            'statusLabel' => get_string('indexingstatus_' . $this->status, 'local_ai_content'),
            'lastIndexedAt' => self::format_iso_time($this->lastindexed),
            'lastIndexedLabel' => self::format_user_time($this->lastindexed),
        ];
    }

    /**
     * Format a time of the API representation as ISO 8601 in the timezone of the current user.
     *
     * @param int $timestamp The time, 0 if there is none.
     * @return ?string The formatted time, null if there is none.
     */
    public static function format_iso_time(int $timestamp): ?string {
        if ($timestamp <= 0) {
            return null;
        }
        return (new \DateTimeImmutable('@' . $timestamp))->setTimezone(\core_date::get_user_timezone_object())->format(DATE_ATOM);
    }

    /**
     * Format a time of the API representation for display in the date format and timezone of the current user.
     *
     * @param int $timestamp The time, 0 if there is none.
     * @return ?string The formatted time, null if there is none.
     */
    public static function format_user_time(int $timestamp): ?string {
        if ($timestamp <= 0) {
            return null;
        }
        return userdate($timestamp, get_string('strftimedatetimeshort', 'langconfig'));
    }
}
