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

namespace local_ai_content\route\parameters;

use core\param;
use core\router\schema\parameters\query_parameter;
use local_ai_content\route\schema\typed_scalar;

/**
 * The "sort" query parameter of a collection: one field, prefixed with "-" to sort descending.
 *
 * Parse the value with {@see \local_ai_content\local\sort_order}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class query_sort extends query_parameter {
    /**
     * Constructor.
     *
     * @param string[] $fields The fields the collection can be sorted by.
     * @param string $default The default sort order, empty for the default order described in the route.
     */
    public function __construct(array $fields, string $default) {
        $values = [];
        foreach ($fields as $field) {
            $values[] = $field;
            $values[] = '-' . $field;
        }
        $description = 'The sort order: a field, prefixed with "-" to sort descending.';
        parent::__construct(
            name: 'sort',
            type: param::RAW,
            description: $description,
            default: $default,
            schema: new typed_scalar(param::RAW, $description, enum: $values),
        );
    }
}

