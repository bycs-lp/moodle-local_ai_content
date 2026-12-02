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
use local_ai_content\local\source;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Source id in the path ({sourceId}), passed to the route method as source record ($source).
 *
 * Only loads the source; whether the user may access it is checked by the route.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class path_source extends path_parameter implements mapped_property_parameter, referenced_object {
    /** @var string Name of the request attribute holding the source. */
    private const ATTRIBUTE = 'source';

    /**
     * Constructor.
     *
     * @param mixed ...$extra Additional arguments of the parameter.
     */
    public function __construct(...$extra) {
        $extra['name'] = 'sourceId';
        $extra['type'] = param::INT;
        $extra['description'] = 'The ID of the AI source (local_ai_content_sources record).';
        $extra['examples'] = [new example(name: 'A source ID', value: 7)];
        parent::__construct(...$extra);
    }

    /**
     * Add the source as request attribute "source".
     *
     * @param ServerRequestInterface $request The request.
     * @param string $value The source id of the path, already validated as integer.
     * @return ServerRequestInterface The request with the source added.
     * @throws not_found_exception If there is no source with this id.
     */
    #[\Override]
    public function add_attributes_for_parameter_value(
        ServerRequestInterface $request,
        string $value,
    ): ServerRequestInterface {
        $source = source::get_record(['id' => (int) $value]);
        if ($source === null) {
            throw new not_found_exception('source', $value);
        }
        return $request->withAttribute(self::ATTRIBUTE, $source);
    }
}
