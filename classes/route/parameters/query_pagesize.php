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

/**
 * The "pagesize" query parameter of a collection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class query_pagesize extends query_parameter {
    /**
     * Constructor.
     *
     * @param int $default The default number of items per page.
     * @param int $max The maximum number of items per page, larger page sizes are reduced to it.
     */
    public function __construct(int $default, int $max) {
        parent::__construct(
            name: 'pagesize',
            type: param::INT,
            description: "The number of items per page, at most {$max}.",
            default: $default,
        );
    }
}

