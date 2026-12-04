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

use core\param;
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
use local_ai_content\local\index_service;
use local_ai_content\local\index_state;
use local_ai_content\local\index_status_service;
use local_ai_content\local\sort_order;
use local_ai_content\route\parameters\path_context;
use local_ai_content\route\parameters\query_page;
use local_ai_content\route\parameters\query_pagesize;
use local_ai_content\route\parameters\query_sort;
use local_ai_content\route\schema\collection_schema;
use local_ai_content\route\schema\index_state_schema;
use local_ai_content\route\schema\typed_scalar;
use local_ai_content\route\scope\source\read;
use local_ai_content\route\scope\source\write;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for the index states of the sources managed in a course.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class index_states {
    /**
     * @var int Default number of index states per page.
     *
     * The source management polls the states of all sources of a course while sources are indexed, so the page size is
     * deliberately above the default page size of 25 of the REST style guide.
     */
    private const DEFAULT_PAGESIZE = 100;

    /** @var int Maximum number of index states per page, deliberately above 100 for the same reason. */
    private const MAX_PAGESIZE = 500;

    /** @var string[] The fields the index states can be sorted by. */
    private const SORT_FIELDS = ['sourceid'];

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
     * @param \core\context $context The context of the course or of an activity in it.
     * @return payload_response The index states of the queued sources (HTTP 202).
     */
    #[route(
        path: '/contexts/{contextId}/index-states',
        method: ['POST'],
        title: 'Index sources',
        description: 'Queues the indexing of the given shared sources with the embedding model of the current user and '
            . 'returns their resulting index states. Either all or none of them are queued. Repeating the request queues the '
            . 'indexing again, which restarts a running indexing.',
        pathtypes: [new path_context()],
        requestbody: new request_body(
            content: new payload_response_type(schema: new schema_object(content: [
                'sourceIds' => new array_of_things(thingtype: new typed_scalar(param::INT, 'The id of a source.')),
            ])),
            required: true,
        ),
        responses: [
            // The indexing runs in adhoc tasks, so the request is only accepted.
            new response(statuscode: 202, description: 'Accepted', content: [
                new json_media_type(schema: new schema_object(content: [
                    'indexStates' => new array_of_things(thingtype: new index_state_schema()),
                ])),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function index_sources(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_manage_access($context);
        $body = (array) $request->getParsedBody();
        if (!array_key_exists('sourceIds', $body)) {
            throw new validation_failed_exception('sourceIds', validation_failed_exception::CODE_REQUIRED);
        }

        $states = $this->indexservice->start_by_ids(array_map('intval', $body['sourceIds']));

        return new payload_response(
            payload: [
                'indexStates' => array_map(static fn(index_state $state): array => $state->to_array(), $states),
            ],
            request: $request,
            response: $response->withStatus(202),
        );
    }

    /**
     * Return the index states of the shared sources managed in a course.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @return payload_response The index states of the page and the pagination.
     */
    #[route(
        path: '/contexts/{contextId}/index-states',
        method: ['GET'],
        title: 'Get the index states of the sources of a course',
        description: 'Returns the index states of the shared activity and document sources of the course and, for users '
            . 'who may manage them, of the shared global documents.',
        pathtypes: [new path_context()],
        queryparams: [
            new query_page(),
            new query_pagesize(self::DEFAULT_PAGESIZE, self::MAX_PAGESIZE),
            new query_sort(self::SORT_FIELDS, 'sourceid'),
        ],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new collection_schema(new index_state_schema())),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_index_states(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $contextids = $this->accessguard->get_managed_contextids($context);
        $params = $request->getQueryParams();
        $page = max(1, (int) $params['page']);
        $pagesize = min(max(1, (int) $params['pagesize']), self::MAX_PAGESIZE);

        $result = $this->statusservice->get_states_for_contexts(
            $contextids,
            new sort_order((string) $params['sort'], self::SORT_FIELDS),
            $page,
            $pagesize,
        );

        return new payload_response(
            payload: [
                'items' => $result['items'],
                'pagination' => ['page' => $page, 'pageSize' => $pagesize, 'totalItems' => $result['total']],
            ],
            request: $request,
            response: $response,
        );
    }
}

