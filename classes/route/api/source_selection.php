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
use core\router\route;
use core\router\schema\objects\array_of_things;
use core\router\schema\parameters\query_parameter;
use core\router\schema\objects\scalar_type;
use core\router\schema\objects\schema_object;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\content\payload_response_type;
use core\router\scope\scopeset;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\local\access_guard;
use local_ai_content\local\source_selection_service;
use local_ai_content\route\parameters\path_context;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for context-specific source selection.
 *
 * GET  /api/rest/v2/local_ai_content/contexts/{contextId}/source-selections
 *     Returns selectable sources for the context and the currently saved source selection.
 *
 * PUT /api/rest/v2/local_ai_content/contexts/{contextId}/source-selections
 *     Saves the selected sources with their selection mode for the given context.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection {
    /** @var int Default number of courses per page of the importable courses. */
    private const DEFAULT_COURSE_PAGESIZE = 25;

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
     * Retrieve selectable source records and the current selection for a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The selectable sources and the selection.
     */
    #[route(
        path: '/contexts/{contextId}/source-selections',
        method: ['GET'],
        title: 'Get selectable sources and selected source IDs for a context',
        description: 'Returns all selectable sources for this context and the source IDs currently selected for it.',
        pathtypes: [
            new path_context(),
        ],
        responses: [
            new \core\router\schema\response\response(
                statuscode: 200,
                description: 'OK',
            ),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read())]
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
     * Search the courses from which sources can be added to the selection.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The courses of the page and the pagination.
     */
    #[route(
        path: '/contexts/{contextId}/source-selections/importable-courses',
        method: ['GET'],
        title: 'Search source-selection importable courses',
        description: 'Returns the courses from which the user may attach external sources, sorted by name. Users who may '
            . 'view all courses search all courses of the site, all other users the courses they are enrolled in. If all '
            . 'courses are searched and more than ' . source_selection_service::MAX_LISTED_COURSES . ' match, no items '
            . 'but only their number is returned.',
        pathtypes: [
            new path_context(),
        ],
        queryparams: [
            new query_parameter(
                name: 'search',
                type: param::RAW,
                description: 'The search term matched against the names and the summary of the courses.',
                default: '',
            ),
            new query_parameter(
                name: 'page',
                type: param::INT,
                description: 'The page, starting at 1.',
                default: 1,
            ),
            new query_parameter(
                name: 'pagesize',
                type: param::INT,
                description: 'The number of courses per page, at most ' . source_selection_service::MAX_LISTED_COURSES . '.',
                default: self::DEFAULT_COURSE_PAGESIZE,
            ),
        ],
        responses: [
            new \core\router\schema\response\response(
                statuscode: 200,
                description: 'OK',
            ),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read())]
    public function get_importable_courses(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $params = $request->getQueryParams();
        $page = max(1, (int) $params['page']);
        // The maximum page size deliberately exceeds the 100 of the REST style guide, see MAX_LISTED_COURSES.
        $pagesize = min(max(1, (int) $params['pagesize']), source_selection_service::MAX_LISTED_COURSES);
        $result = $this->selectionservice->search_importable_courses($context->id, (string) $params['search'], $page, $pagesize);

        return new payload_response(
            payload: [
                'items' => $result['courses'],
                'pagination' => [
                    'page' => $page,
                    'pageSize' => $pagesize,
                    'totalItems' => $result['total'],
                ],
            ],
            request: $request,
            response: $response,
        );
    }

    /**
     * Retrieve available sources for one selected foreign course.
     *
     * @param ServerRequestInterface $request The request, query parameter sourceCourseId is the foreign course.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The selectable sources of the foreign course.
     */
    #[route(
        path: '/contexts/{contextId}/source-selections/importable-sources',
        method: ['GET'],
        title: 'Get source-selection importable sources',
        description: 'Returns selectable source options for one foreign course.',
        pathtypes: [
            new path_context(),
        ],
        queryparams: [
            new query_parameter(
                name: 'sourceCourseId',
                type: param::INT,
                description: 'The source course ID.',
                required: true,
            ),
        ],
        responses: [
            new \core\router\schema\response\response(
                statuscode: 200,
                description: 'OK',
            ),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read())]
    public function get_importable_sources(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        // The router has already validated the required query parameter.
        $sourcecourseid = (int)$request->getQueryParams()['sourceCourseId'];
        $sources = $this->selectionservice->get_importable_sources_for_course($context->id, $sourcecourseid)->to_array();

        return new payload_response(
            payload: [
                'courseActivities' => $sources['courseActivities'],
                'courseDocuments' => $sources['courseDocuments'],
            ],
            request: $request,
            response: $response,
        );
    }

    /**
     * Save the selected sources for a context.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The Moodle context.
     * @return payload_response The stored selection.
     */
    #[route(
        path: '/contexts/{contextId}/source-selections',
        method: ['PUT'],
        title: 'Save the source selection for a context',
        description: 'Replaces the sources selected for this context. The mode of every source is "search" (the relevant '
            . 'passages are searched) or "full" (the complete content is used). Returns the stored selection, sources that '
            . 'may not be selected with the requested mode are dropped.',
        pathtypes: [
            new path_context(),
        ],
        requestbody: new \core\router\schema\request_body(
            content: new payload_response_type(
                schema: new schema_object([
                    'selectedSources' => new array_of_things(thingtype: new schema_object([
                        'id' => new scalar_type(param::INT),
                        'mode' => new scalar_type(param::ALPHA),
                    ])),
                ]),
            ),
        ),
        responses: [
            new \core\router\schema\response\response(
                statuscode: 200,
                description: 'OK',
                content: [
                    new json_media_type(
                        schema: new schema_object([
                            'selectedSources' => new array_of_things(thingtype: new schema_object([
                                'id' => new scalar_type(param::INT),
                                'mode' => new scalar_type(param::ALPHA),
                            ])),
                        ]),
                    ),
                ],
            ),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read(), new \local_ai_content\route\scope\source\write())]
    public function save_source_selection(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $body = (array)$request->getParsedBody();
        $requestedmodes = [];
        // Body keys are client input, a missing list means no source.
        foreach ($body['selectedSources'] ?? [] as $selectedsource) {
            foreach (['id', 'mode'] as $field) {
                if (!isset($selectedsource[$field])) {
                    throw new validation_failed_exception(
                        'selectedSources.' . $field,
                        validation_failed_exception::CODE_REQUIRED,
                    );
                }
            }
            $requestedmodes[(int)$selectedsource['id']] = $selectedsource['mode'];
        }

        return new payload_response(
            payload: $this->selectionservice->save_selection($context->id, $requestedmodes)->to_array(),
            request: $request,
            response: $response,
        );
    }
}
