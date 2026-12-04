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
use core\router\schema\objects\schema_object;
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
use local_ai_content\route\schema\typed_scalar;
use local_ai_content\route\scope\source\read;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API route for the courses from which sources can be added to the source selection of a context.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class importable_courses {
    /** @var int Default number of courses per page. */
    private const DEFAULT_PAGESIZE = 25;

    /** @var string[] The fields the courses can be sorted by. */
    private const SORT_FIELDS = ['fullname', 'shortname'];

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
     * Search the courses from which sources can be added to the source selection of a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The courses of the page and the pagination.
     */
    #[route(
        path: '/contexts/{contextId}/importable-courses',
        method: ['GET'],
        title: 'Search the courses to add sources from',
        description: 'Returns the courses from which the user may add sources to the source selection of the context, without '
            . 'the course of the context. Users who may view all courses search all courses of the site, all other users the '
            . 'courses they are enrolled in. If all courses are searched and more than '
            . source_selection_service::MAX_LISTED_COURSES . ' match, no items but only their number is returned, so the '
            . 'search has to be refined.',
        pathtypes: [new path_context()],
        queryparams: [
            new query_parameter(
                name: 'search',
                type: param::RAW,
                description: 'The search term matched against the names and the summary of the courses.',
                default: '',
            ),
            new query_page(),
            // Users who teach or train are often enrolled in more than 100 courses and still want to pick them from a list,
            // so the maximum page size is deliberately above the maximum page size of 100 of the REST style guide.
            new query_pagesize(self::DEFAULT_PAGESIZE, source_selection_service::MAX_LISTED_COURSES),
            new query_sort(self::SORT_FIELDS, 'fullname'),
        ],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new collection_schema(new schema_object(content: [
                    'id' => new typed_scalar(param::INT, 'The id of the course.'),
                    'name' => new typed_scalar(param::TEXT, 'The formatted full name of the course.'),
                    'shortName' => new typed_scalar(param::TEXT, 'The formatted short name of the course.'),
                ]))),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_importable_courses(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $params = $request->getQueryParams();
        $page = max(1, (int) $params['page']);
        $pagesize = min(max(1, (int) $params['pagesize']), source_selection_service::MAX_LISTED_COURSES);
        $result = $this->selectionservice->search_importable_courses(
            $context->id,
            (string) $params['search'],
            new sort_order((string) $params['sort'], self::SORT_FIELDS),
            $page,
            $pagesize,
        );

        return new payload_response(
            payload: [
                'items' => $result['courses'],
                'pagination' => ['page' => $page, 'pageSize' => $pagesize, 'totalItems' => $result['total']],
            ],
            request: $request,
            response: $response,
        );
    }
}

