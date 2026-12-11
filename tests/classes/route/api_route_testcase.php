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

namespace local_ai_content\tests\route;

use core\tests\router\route_testcase;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\StreamInterface;

/**
 * Route testcase sending the session key with state-changing API requests.
 *
 * Moodle 5.3 requires the session key for cookie-authenticated REST writes, but its route testcase does not send it.
 * Since Moodle 6.0 the core route testcase adds it itself.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
abstract class api_route_testcase extends route_testcase {
    #[\Override]
    protected function process_api_request(
        string $method,
        string $path,
        array $headers = ['HTTP_ACCEPT' => 'application/json'],
        ?StreamInterface $body = null,
        array $cookies = [],
        array $serverparams = [],
    ): ResponseInterface {
        if (in_array($method, ['DELETE', 'PATCH', 'POST', 'PUT'], true)) {
            $headers['X-Moodle-Sesskey'] = sesskey();
        }
        return parent::process_api_request($method, $path, $headers, $body, $cookies, $serverparams);
    }
}
