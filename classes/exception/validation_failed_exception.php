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

namespace local_ai_content\exception;

use core\exception\moodle_exception;
use core\exception\response_aware_exception;
use local_ai_content\route\responses\validation_failed_response;

/**
 * A well-formed request with a field failing the validation, answered with HTTP 422 by the REST API.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class validation_failed_exception extends moodle_exception implements response_aware_exception {
    /** @var string Code of a required field missing in the request. */
    public const CODE_REQUIRED = 'fieldrequired';

    /** @var string Code of a field with an invalid value. */
    public const CODE_INVALID = 'fieldinvalid';

    /** @var string Code of a field which cannot be changed. */
    public const CODE_READONLY = 'fieldreadonly';

    /**
     * Constructor.
     */
    public function __construct(
        /** @var string The path of the field in the request, using its camelCase property names (e.g. "selectedSources.mode"). */
        public readonly string $field,
        /** @var string One of the CODE_* constants, the stable code of the validation failure. */
        public readonly string $failurecode,
    ) {
        parent::__construct('error_' . $failurecode, 'local_ai_content', '', $field);
    }

    #[\Override]
    public function get_response_classname(): string {
        return validation_failed_response::class;
    }
}


