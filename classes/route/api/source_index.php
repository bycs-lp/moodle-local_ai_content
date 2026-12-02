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

use core\output\stored_progress_bar;
use core\param;
use core\router\route;
use core\router\schema\objects\array_of_things;
use core\router\schema\objects\schema_object;
use core\router\schema\parameters\path_parameter;
use core\router\schema\request_body;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response as route_response;
use core\router\scope\scopeset;
use local_ai_content\local\access_guard;
use local_ai_content\local\index_service;
use local_ai_content\local\index_state;
use local_ai_content\local\index_status_service;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for the indexing state of sources.
 *
 * Both routes return the same index state data object so the frontend has exactly one status format.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_index {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var index_service The indexing service. */
        private readonly index_service $indexservice,
        /** @var index_status_service Service deriving the indexing states of sources. */
        private readonly index_status_service $statusservice,
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
    ) {
    }

    /**
     * Index sources with the embedding model of the current user.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @return payload_response The started indexes (HTTP 202).
     */
    #[route(
        path: '/source-indexes',
        method: ['POST'],
        title: 'Index sources',
        description: 'Queues the indexing of the given sources with the embedding model of the current user and returns the '
            . 'resulting index states. Either all or none of them are queued.',
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object([
                    'sourceIds' => new array_of_things(thingtype: param::INT),
                ]),
            ),
        ),
        responses: [
            // The indexing runs in adhoc tasks, so the request is only accepted.
            new route_response(statuscode: 202, description: 'Accepted'),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read(), new \local_ai_content\route\scope\source\write())]
    public function index_sources(
        ServerRequestInterface $request,
        ResponseInterface $response,
    ): payload_response {
        $body = (array)$request->getParsedBody();
        if (!array_key_exists('sourceIds', $body)) {
            throw new \invalid_parameter_exception('Missing field sourceIds.');
        }

        $states = $this->indexservice->start_by_ids(array_map('intval', $body['sourceIds']));

        return new payload_response(
            payload: [
                'items' => array_map(static fn(index_state $state): array => $state->to_array(), $states),
            ],
            request: $request,
            response: $response->withStatus(202),
        );
    }

    /**
     * Return the index state of every source visible in the given context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param int $contextId The active context id.
     * @return payload_response The index states of the sources.
     */
    #[route(
        path: '/contexts/{contextId}/index-states',
        method: ['GET'],
        title: 'Get source index states',
        description: 'Returns the index state of all managed sources of one context.',
        pathtypes: [
            new path_parameter(
                name: 'contextId',
                type: param::INT,
                description: 'The Moodle context ID.',
            ),
        ],
        responses: [
            new route_response(statuscode: 200, description: 'OK'),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read())]
    public function get_index_states(
        ServerRequestInterface $request,
        ResponseInterface $response,
        int $contextId,
    ): payload_response {
        $context = \context_helper::instance_by_id($contextId, MUST_EXIST);
        $contextids = $this->accessguard->get_managed_contextids($context);

        return new payload_response(
            payload: [
                'items' => $this->statusservice->get_states_for_contexts($contextids),
                'pollIntervalSeconds' => stored_progress_bar::get_timeout(),
            ],
            request: $request,
            response: $response,
        );
    }
}
