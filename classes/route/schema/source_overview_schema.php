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
use local_ai_content\local\index_service;

/**
 * Schema of the source overview of a course, the singleton resource behind the source management page.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_overview_schema extends schema_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'courseContextId' => new typed_scalar(param::INT, 'The context of the course whose sources are managed.'),
            'canManageGlobalSources' => new typed_scalar(param::BOOL, 'Whether the current user may manage global documents.'),
            'canUseGlobalSources' => new typed_scalar(param::BOOL, 'Whether the current user may use global documents.'),
            'indexingAvailable' => new typed_scalar(param::BOOL, 'Whether the current user can index sources in the course.'),
            'indexingUnavailableReason' => new typed_scalar(
                param::ALPHA,
                'Why sources cannot be indexed: no vector store or no embedding model; null if they can be indexed.',
                nullable: true,
                enum: [index_service::UNAVAILABLE_NOVECSTORE, index_service::UNAVAILABLE_NOEMBEDDING],
            ),
            'pollIntervalSeconds' => new typed_scalar(param::INT, 'The interval for polling the index states of running tasks.'),
            'courseSections' => new array_of_things(thingtype: new schema_object(content: [
                'id' => new typed_scalar(param::INT, 'The id of the course section.'),
                'name' => new typed_scalar(param::TEXT, 'The name of the course section.'),
            ])),
            'modules' => new array_of_things(thingtype: new schema_object(content: [
                'cmId' => new typed_scalar(param::INT, 'The id of the course module.'),
                'modName' => new typed_scalar(param::PLUGIN, 'The name of the activity module.'),
                'modDisplayName' => new typed_scalar(param::TEXT, 'The localised name of the activity type.'),
                'iconUrl' => new typed_scalar(param::URL, 'The url of the activity icon.'),
                'name' => new typed_scalar(param::TEXT, 'The name of the activity.'),
                'url' => new typed_scalar(param::URL, 'The url of the view page, null if the activity has none.', nullable: true),
                'sectionId' => new typed_scalar(
                    param::INT,
                    'The course section in course formats with sections, null otherwise.',
                    nullable: true,
                ),
                'sourceId' => new typed_scalar(param::INT, 'The id of the source, 0 if the activity has never been shared.'),
                'enabled' => new typed_scalar(param::BOOL, 'Whether the activity is shared with AI.'),
                'readable' => new typed_scalar(
                    param::BOOL,
                    'Whether the content can be read, false only for shared activities which cannot be read anymore.',
                ),
                'indexState' => new index_state_schema(),
            ])),
            'globalDocuments' => new array_of_things(thingtype: new source_schema()),
            'courseDocuments' => new array_of_things(thingtype: new source_schema()),
        ]);
    }
}
