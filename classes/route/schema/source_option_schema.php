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
use local_ai_content\local\source;
use local_ai_content\local\source_selection_store;

/**
 * Schema of a source which can be selected for a context, see {@see \local_ai_content\local\selectable_source::to_array()}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_option_schema extends schema_object {
    /** @var string[] The modes a source can be selected with. */
    public const MODES = [source_selection_store::MODE_SEARCH, source_selection_store::MODE_FULL];

    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'id' => new typed_scalar(param::INT, 'The id of the source.'),
            'cmId' => new typed_scalar(param::INT, 'The course module of an activity source, null otherwise.', nullable: true),
            'name' => new typed_scalar(param::TEXT, 'The name of the source.'),
            'sourceType' => new typed_scalar(
                param::ALPHA,
                'The type of the source.',
                enum: [source::TYPE_MODULE, source::TYPE_DOCUMENT, source::TYPE_EXTERNAL],
            ),
            'typeName' => new typed_scalar(param::TEXT, 'The localised type of the source, for activities the activity type.'),
            'iconUrl' => new typed_scalar(param::RAW, 'The url of the activity icon, empty for other sources.'),
            'origin' => new typed_scalar(param::TEXT, 'The name of the course or the site the source belongs to.'),
            'modes' => new array_of_things(thingtype: new typed_scalar(
                param::ALPHA,
                'A mode the source can be selected with: search the relevant passages or use the complete content.',
                enum: self::MODES,
            )),
            'contentLength' => new typed_scalar(
                param::INT,
                'The number of characters of the content, null if unknown.',
                nullable: true,
            ),
            'description' => new typed_scalar(param::TEXT, 'The plain text description of the source, empty if it has none.'),
            'url' => new typed_scalar(
                param::URL,
                'The url of the view page of the activity of an activity source, null for other sources or activities '
                    . 'without view page.',
                nullable: true,
            ),
            'sectionId' => new typed_scalar(
                param::INT,
                'The course section of an activity in course formats with sections, null otherwise.',
                nullable: true,
            ),
            'outdated' => new typed_scalar(
                param::BOOL,
                'Whether the content changed since the source was indexed with the embedding model of the current user.',
            ),
        ]);
    }
}
