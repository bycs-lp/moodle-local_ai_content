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

namespace local_ai_content\route\schema;

use core\param;
use core\router\schema\objects\array_of_things;
use core\router\schema\objects\schema_object;
use core\router\schema\objects\type_base;

/**
 * Schema of one page of a collection: the items of the page and the pagination of all items.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class collection_schema extends schema_object {
    /**
     * Constructor.
     *
     * @param type_base $itemschema The schema of one item.
     */
    public function __construct(type_base $itemschema) {
        parent::__construct(content: [
            'items' => new array_of_things(thingtype: $itemschema),
            'pagination' => new schema_object(content: [
                'page' => new typed_scalar(param::INT, 'The page, starting at 1.'),
                'pageSize' => new typed_scalar(param::INT, 'The maximum number of items per page.'),
                'totalItems' => new typed_scalar(param::INT, 'The number of all items.'),
            ]),
        ]);
    }
}

