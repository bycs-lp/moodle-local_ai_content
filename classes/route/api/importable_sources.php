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
use core\router\schema\parameters\query_parameter;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use local_ai_content\local\access_guard;
use local_ai_content\local\sort_order;
use local_ai_content\local\source_selection_service;
use local_ai_content\route\parameters\path_context;
use local_ai_content\route\parameters\query_page;
use local_ai_content\route\parameters\query_pagesize;
use local_ai_content\route\parameters\query_sort;
use local_ai_content\route\schema\collection_schema;
use local_ai_content\route\schema\source_option_schema;
use local_ai_content\route\scope\source\read;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API route for the sources of another course which can be added to the source selection of a context.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class importable_sources {
    /**
     * @var int Default number of sources per page.
     *
     * The source selection lists all sources of the chosen course at once, so the page size is deliberately above the
     * default page size of 25 of the REST style guide.
     */
    private const DEFAULT_PAGESIZE = 100;

    /** @var int Maximum number of sources per page, deliberately above 100 for the same reason. */
    private const MAX_PAGESIZE = 500;

    /** @var string[] The fields the sources can be sorted by. */
    private const SORT_FIELDS = ['name'];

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
     * Return the sources of another course which can be added to the source selection of a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The sources of the page and the pagination.
     */
    #[route(
        path: '/contexts/{contextId}/importable-sources',
        method: ['GET'],
        title: 'Get the sources of a course to add to the source selection',
        description: 'Returns the sources of the given course which the user may add to the source selection of the context. '
            . 'Without sort order, the activities come first in the order of the course page, followed by the documents '
            . 'sorted by name.',
        pathtypes: [new path_context()],
        queryparams: [
            new query_parameter(
                name: 'sourcecourseid',
                type: param::INT,
                description: 'The id of the course to add sources from.',
                required: true,
            ),
            new query_page(),
            new query_pagesize(self::DEFAULT_PAGESIZE, self::MAX_PAGESIZE),
            new query_sort(self::SORT_FIELDS, ''),
        ],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new collection_schema(new source_option_schema())),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_importable_sources(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $params = $request->getQueryParams();
        $page = max(1, (int) $params['page']);
        $pagesize = min(max(1, (int) $params['pagesize']), self::MAX_PAGESIZE);
        $sort = (string) $params['sort'];
        // The router has already validated the required query parameter.
        $result = $this->selectionservice->get_importable_sources_page(
            $context->id,
            (int) $params['sourcecourseid'],
            $sort === '' ? null : new sort_order($sort, self::SORT_FIELDS),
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

