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
use core\router\schema\objects\schema_object;
use local_ai_content\local\source;

/**
 * Schema of a module or document source as managed in a course.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_schema extends schema_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'id' => new typed_scalar(param::INT, 'The id of the source.'),
            'sourceType' => new typed_scalar(
                param::ALPHA,
                'The type of the source: the content of an activity or a document.',
                enum: [source::TYPE_MODULE, source::TYPE_DOCUMENT],
            ),
            'contextId' => new typed_scalar(
                param::INT,
                'The context the source belongs to: the course context or, for global documents, the system context.',
            ),
            'cmId' => new typed_scalar(param::INT, 'The course module of an activity source, null for documents.', nullable: true),
            'name' => new typed_scalar(param::TEXT, 'The name of the source.'),
            'description' => new typed_scalar(param::RAW, 'The description of a document, empty for activity sources.'),
            'content' => new typed_scalar(
                param::RAW,
                'The plain text content of a document, null for activity sources, whose content is read from the activity.',
                nullable: true,
            ),
            'fileName' => new typed_scalar(
                param::FILE,
                'The name of the file of a document created from a file, null otherwise. The content of such a document is '
                    . 'extracted from the file when it is indexed and empty before.',
                nullable: true,
            ),
            'fileUrl' => new typed_scalar(
                param::URL,
                'The download URL of the file of a document, null without file.',
                nullable: true,
            ),
            'enabled' => new typed_scalar(param::BOOL, 'Whether the source is shared with AI.'),
            'canEdit' => new typed_scalar(param::BOOL, 'Whether the current user may edit and delete the document.'),
            'indexState' => new index_state_schema(),
        ]);
    }
}
