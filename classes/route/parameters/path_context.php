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

use core\exception\not_found_exception;
use core\param;
use core\router\schema\example;
use core\router\schema\parameters\mapped_property_parameter;
use core\router\schema\parameters\path_parameter;
use core\router\schema\referenced_object;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Context id in the path ({contextId}), passed to the route method as context object ($context).
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class path_context extends path_parameter implements mapped_property_parameter, referenced_object {
    /** @var string Name of the request attribute holding the context. */
    private const ATTRIBUTE = 'context';

    /**
     * Constructor.
     *
     * @param mixed ...$extra Additional arguments of the parameter.
     */
    public function __construct(...$extra) {
        $extra['name'] = 'contextId';
        $extra['type'] = param::INT;
        $extra['description'] = 'The Moodle context ID.';
        $extra['examples'] = [new example(name: 'A context ID', value: 42)];
        parent::__construct(...$extra);
    }

    /**
     * Add the context as request attribute "context".
     *
     * @param ServerRequestInterface $request The request.
     * @param string $value The context id of the path, already validated as integer.
     * @return ServerRequestInterface The request with the context added.
     * @throws not_found_exception If there is no context with this id.
     */
    #[\Override]
    public function add_attributes_for_parameter_value(
        ServerRequestInterface $request,
        string $value,
    ): ServerRequestInterface {
        $context = \core\context::instance_by_id((int) $value, IGNORE_MISSING);
        if ($context === false) {
            throw new not_found_exception('context', $value);
        }
        return $request->withAttribute(self::ATTRIBUTE, $context);
    }
}
