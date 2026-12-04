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

use local_ai_content\exception\validation_failed_exception;

/**
 * The sort order of a collection as requested with the "sort" query parameter of the REST API, e.g. "-name".
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class sort_order {
    /** @var string The field to sort by. */
    public readonly string $field;

    /** @var bool Whether to sort descending. */
    public readonly bool $descending;

    /**
     * Parse a requested sort order.
     *
     * @param string $value The requested sort order: a field, prefixed with "-" to sort descending.
     * @param string[] $fields The fields the collection can be sorted by.
     * @throws validation_failed_exception If the collection cannot be sorted by the field.
     */
    public function __construct(string $value, array $fields) {
        $this->descending = str_starts_with($value, '-');
        $this->field = $this->descending ? substr($value, 1) : $value;
        if (!in_array($this->field, $fields, true)) {
            throw new validation_failed_exception('sort', validation_failed_exception::CODE_INVALID);
        }
    }

    /**
     * Compare two values in this sort order, e.g. as usort() callback.
     *
     * @param int|string $a The first value.
     * @param int|string $b The second value.
     * @return int Less than, equal to or greater than 0 if the first value sorts before, equal to or after the second one.
     */
    public function compare(int|string $a, int|string $b): int {
        $result = is_string($a) && is_string($b) ? \core_text::strtolower($a) <=> \core_text::strtolower($b) : $a <=> $b;
        return $this->descending ? -$result : $result;
    }
}

