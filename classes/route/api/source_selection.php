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

namespace local_ai_content\route\api;

use core\router\require_login;
use core\router\route;
use core\router\schema\objects\array_of_things;
use core\router\schema\objects\schema_object;
use core\router\schema\request_body;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\local\access_guard;
use local_ai_content\local\source_selection_service;
use local_ai_content\route\parameters\path_context;
use local_ai_content\route\schema\selected_source_schema;
use local_ai_content\route\schema\source_selection_schema;
use local_ai_content\route\scope\source\read;
use local_ai_content\route\scope\source\write;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for the source selection of a context, a singleton resource of the context.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var source_selection_service Service providing the source selection logic. */
        private readonly source_selection_service $selectionservice,
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
    ) {
    }

    /**
     * Return the source selection of a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The source selection.
     */
    #[route(
        path: '/contexts/{contextId}/source-selection',
        method: ['GET'],
        title: 'Get the source selection of a context',
        description: 'Returns the sources selectable in the context and the sources currently selected for it.',
        pathtypes: [new path_context()],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_selection_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_source_selection(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);

        return new payload_response(
            payload: $this->selectionservice->get_selection_overview($context)->to_array(),
            request: $request,
            response: $response,
        );
    }

    /**
     * Replace the selected sources of a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The source selection after the change.
     */
    #[route(
        path: '/contexts/{contextId}/source-selection',
        method: ['PUT'],
        title: 'Replace the selected sources of a context',
        description: 'Replaces the sources selected for the context. Sources which do not exist, are not accessible or may '
            . 'not be selected with the requested mode are dropped. Returns the source selection as stored.',
        pathtypes: [new path_context()],
        requestbody: new request_body(
            content: new payload_response_type(schema: new schema_object(content: [
                'selectedSources' => new array_of_things(thingtype: new selected_source_schema()),
            ])),
            required: true,
        ),
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_selection_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function save_source_selection(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $body = (array) $request->getParsedBody();
        if (!array_key_exists('selectedSources', $body)) {
            throw new validation_failed_exception('selectedSources', validation_failed_exception::CODE_REQUIRED);
        }
        $requestedmodes = [];
        foreach ($body['selectedSources'] as $selectedsource) {
            foreach (['id', 'mode'] as $field) {
                if (!isset($selectedsource[$field])) {
                    throw new validation_failed_exception(
                        'selectedSources.' . $field,
                        validation_failed_exception::CODE_REQUIRED,
                    );
                }
            }
            $requestedmodes[(int) $selectedsource['id']] = (string) $selectedsource['mode'];
        }
        $this->selectionservice->save_selection($context->id, $requestedmodes);

        return new payload_response(
            payload: $this->selectionservice->get_selection_overview($context)->to_array(),
            request: $request,
            response: $response,
        );
    }
}

