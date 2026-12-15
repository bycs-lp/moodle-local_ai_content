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

/**
 * Schema of the source selection of a context, see {@see \local_ai_content\local\source_selection_overview::to_array()}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection_schema extends schema_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'globalDocuments' => new array_of_things(thingtype: new source_option_schema()),
            'courseActivities' => new array_of_things(thingtype: new source_option_schema()),
            'courseDocuments' => new array_of_things(thingtype: new source_option_schema()),
            'externalSources' => new array_of_things(thingtype: new source_option_schema()),
            'courseSections' => new array_of_things(thingtype: new schema_object(content: [
                'id' => new typed_scalar(param::INT, 'The id of the course section.'),
                'name' => new typed_scalar(param::TEXT, 'The name of the course section.'),
            ])),
            'selectedSources' => new array_of_things(thingtype: new selected_source_schema()),
            'canSelect' => new typed_scalar(param::BOOL, 'Whether the current user may change the selection.'),
            'canUseGlobalSources' => new typed_scalar(param::BOOL, 'Whether the current user may use global documents.'),
            'fullContentWarnChars' => new typed_scalar(
                param::INT,
                'The number of characters of a complete content above which a warning is shown, 0 for no warning.',
            ),
            'fullContentTotalWarnChars' => new typed_scalar(
                param::INT,
                'The number of characters of all complete contents above which a warning is shown, 0 for no warning.',
            ),
            'canManageSources' => new typed_scalar(
                param::BOOL,
                'Whether the current user may manage the sources of the course of the context.',
            ),
        ]);
    }
}
