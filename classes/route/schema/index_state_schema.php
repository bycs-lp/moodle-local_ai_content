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
use local_ai_content\local\index_state;
use local_ai_content\local\model_index;

/**
 * Schema of the indexing state of a source, see {@see index_state::to_array()}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class index_state_schema extends schema_object {
    /** @var string[] The statuses of the index of one embedding model. */
    private const MODEL_STATUSES = [
        model_index::STATUS_QUEUED,
        model_index::STATUS_RUNNING,
        model_index::STATUS_INDEXED,
        model_index::STATUS_FAILED,
        model_index::STATUS_OUTDATED,
    ];

    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'sourceId' => new typed_scalar(param::INT, 'The id of the source, 0 if the source does not exist yet.'),
            'status' => new typed_scalar(
                param::ALPHA,
                'The summarized status of the indexes of all embedding models, "idle" if the source has no index.',
                enum: [index_state::STATUS_IDLE, ...self::MODEL_STATUSES],
            ),
            'statusLabel' => new typed_scalar(param::TEXT, 'The localised status.'),
            'hasIndex' => new typed_scalar(param::BOOL, 'Whether the source has an index of any embedding model.'),
            'percent' => new typed_scalar(param::FLOAT, 'The progress of the running indexing task in percent.'),
            'message' => new typed_scalar(param::TEXT, 'The progress or error message of the indexing task.'),
            'debugInfo' => new typed_scalar(param::RAW, 'Technical failure details, empty unless developer debugging is enabled.'),
            'lastIndexedAt' => new typed_scalar(
                param::RAW,
                'The time of the last successful indexing (ISO 8601, timezone of the user), null if never indexed.',
                nullable: true,
            ),
            'lastIndexedLabel' => new typed_scalar(
                param::TEXT,
                'The time of the last successful indexing formatted for display, null if never indexed.',
                nullable: true,
            ),
            'models' => new array_of_things(thingtype: new schema_object(content: [
                'model' => new typed_scalar(param::TEXT, 'The name of the embedding model.'),
                'status' => new typed_scalar(param::ALPHA, 'The status of the index.', enum: self::MODEL_STATUSES),
                'statusLabel' => new typed_scalar(param::TEXT, 'The localised status.'),
                'lastIndexedAt' => new typed_scalar(
                    param::RAW,
                    'The time of the last successful indexing (ISO 8601, timezone of the user), null if never indexed.',
                    nullable: true,
                ),
                'lastIndexedLabel' => new typed_scalar(
                    param::TEXT,
                    'The time of the last successful indexing formatted for display, null if never indexed.',
                    nullable: true,
                ),
            ])),
            'currentModel' => new typed_scalar(
                param::TEXT,
                'The embedding model of the current user, null if the user has none.',
                nullable: true,
            ),
            'canIndexCurrentModel' => new typed_scalar(
                param::BOOL,
                'Whether the source can additionally be indexed with the embedding model of the current user.',
            ),
        ]);
    }
}


