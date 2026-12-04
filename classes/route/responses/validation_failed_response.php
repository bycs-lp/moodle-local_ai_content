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

namespace local_ai_content\route\responses;

use core\router\response\exception_response;
use local_ai_content\exception\validation_failed_exception;
use Psr\Http\Message\ServerRequestInterface;

/**
 * HTTP 422 response of a well-formed request failing the field validation.
 *
 * Follows the REST style guide: the RFC 9457 problem object carries a top-level "details" array with the failed field,
 * its stable lowercase code and a human-readable message.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class validation_failed_response extends exception_response {
    #[\Override]
    public static function get_exception_status_code(): int {
        return 422;
    }

    #[\Override]
    protected static function get_response_description(): string {
        // Abstract in Moodle 5.3, \core\router\util::get_status_description() only exists since Moodle 6.0.
        return 'Unprocessable Content';
    }

    /**
     * Add the field details of the validation failure to the problem object (Moodle 6.0 and later).
     *
     * No #[\Override]: the parent method only exists since Moodle 6.0.
     *
     * @param \Exception $exception The validation failure, a {@see validation_failed_exception}.
     * @param ServerRequestInterface $request The request.
     * @return array The problem object.
     */
    protected static function get_response_payload(\Exception $exception, ServerRequestInterface $request): array {
        return self::add_details(parent::get_response_payload($exception, $request), $exception);
    }

    /**
     * Add the field details of the validation failure to the payload (Moodle 5.3, deprecated since Moodle 6.0).
     *
     * @param \Exception $exception The validation failure, a {@see validation_failed_exception}.
     * @param mixed ...$extra Additional data passed by the core.
     * @return array The payload.
     */
    #[\Override]
    protected static function get_payload_data(\Exception $exception, ...$extra): array {
        return self::add_details(parent::get_payload_data($exception, ...$extra), $exception);
    }

    /**
     * Add the field details of a validation failure to the payload.
     *
     * @param array $data The payload created by the core.
     * @param \Exception $exception The validation failure, a {@see validation_failed_exception}.
     * @return array The payload including the field details.
     */
    private static function add_details(array $data, \Exception $exception): array {
        if ($exception instanceof validation_failed_exception) {
            $data['details'] = [[
                'field' => $exception->field,
                'code' => $exception->failurecode,
                'message' => $exception->getMessage(),
            ]];
        }
        return $data;
    }
}

