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
use core\router\schema\parameters\query_parameter;
use core\router\schema\objects\schema_object;
use core\router\schema\objects\scalar_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\content\payload_response_type;
use core\router\scope\scopeset;
use local_ai_content\local\access_guard;
use local_ai_content\local\source_selection_service;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for context-specific source selection.
 *
 * GET  /api/rest/v2/local_ai_content/contexts/{contextId}/source-selections
 *     Returns selectable sources for the context and the currently saved source selection.
 *
 * PUT /api/rest/v2/local_ai_content/contexts/{contextId}/source-selections
 *     Saves the selected source IDs for the given context.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selection {
    /** @var int Default number of courses per page of the importable courses. */
    private const DEFAULT_COURSE_PAGESIZE = 25;

    /**
     * @var int Maximum number of courses per page of the importable courses.
     *
     * Deliberately deviates from the maximum page size of 100 of the REST style guide: users who teach or train often
     * are enrolled in more than 100 courses and still want to pick them from a list, so the course autocomplete loads
     * one page with all of them. With more courses the user has to search. The limit still bounds the response size.
     */
    private const MAX_COURSE_PAGESIZE = 1000;

    /**
     * Constructor.
     *
     * @param source_selection_service $selectionservice Service providing the source selection logic.
     * @param access_guard $accessguard Enforces the access rules for the current user.
     */
    public function __construct(
        private readonly source_selection_service $selectionservice,
        private readonly access_guard $accessguard,
    ) {
    }

    /**
     * Retrieve selectable source records and the current selection for a context.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param int $contextid The Moodle context ID.
     * @return payload_response
     */
    #[route(
        path: '/contexts/{contextId}/source-selections',
        method: ['GET'],
        title: 'Get selectable sources and selected source IDs for a context',
        description: 'Returns all selectable sources for this context and the source IDs currently selected for it.',
        pathtypes: [
            new \core\router\schema\parameters\path_parameter(
                name: 'contextId',
                type: param::INT,
                description: 'The Moodle context ID.',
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
    public function get_source_selection(
        ServerRequestInterface $request,
        ResponseInterface $response,
        int $contextId,
    ): payload_response {
        $context = \context_helper::instance_by_id($contextId);
        $this->accessguard->require_use_access($context);

        $groupedsources = $this->selectionservice->get_grouped_sources_for_context($contextId);
        $selection = $this->selectionservice->get_selection($contextId);

        return new payload_response(
            payload: $groupedsources + $selection + [
                'canSelect' => has_capability('local/ai_content:selectsources', $context),
                // The course search of the import view needs a search term if all courses are searched.
                'canSearchAllCourses' => $this->selectionservice->can_search_all_courses(),
                'minCourseSearchLength' => source_selection_service::MIN_COURSE_SEARCH_LENGTH,
                // Config values, the frontend warns about complete contents above these lengths.
                'fullContentWarnChars' => (int) get_config('local_ai_content', 'fullcontentwarnchars'),
                'fullContentTotalWarnChars' => (int) get_config('local_ai_content', 'fullcontenttotalwarnchars'),
            ],
            request: $request,
            response: $response,
        );
    }

    /**
     * Search the courses from which sources can be added to the selection.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param int $contextId The Moodle context ID.
     * @return payload_response
     */
    #[route(
        path: '/contexts/{contextId}/source-selections/importable-courses',
        method: ['GET'],
        title: 'Search source-selection importable courses',
        description: 'Returns the courses from which the user may attach external sources, sorted by name. Users who may '
            . 'view all courses search all courses of the site and have to enter at least '
            . source_selection_service::MIN_COURSE_SEARCH_LENGTH . ' characters, all other users get the courses they '
            . 'are enrolled in.',
        pathtypes: [
            new \core\router\schema\parameters\path_parameter(
                name: 'contextId',
                type: param::INT,
                description: 'The Moodle context ID.',
            ),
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
                description: 'The number of courses per page, at most ' . self::MAX_COURSE_PAGESIZE . '.',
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
        int $contextId,
    ): payload_response {
        $context = \context_helper::instance_by_id($contextId);
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $params = $request->getQueryParams();
        $page = max(1, (int) $params['page']);
        $pagesize = min(max(1, (int) $params['pagesize']), self::MAX_COURSE_PAGESIZE);
        $result = $this->selectionservice->search_importable_courses($contextId, (string) $params['search'], $page, $pagesize);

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
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param int $contextId The Moodle context ID.
     * @param int $sourceCourseId The source course ID.
     * @return payload_response
     */
    #[route(
        path: '/contexts/{contextId}/source-selections/importable-sources',
        method: ['GET'],
        title: 'Get source-selection importable sources',
        description: 'Returns selectable source options for one foreign course.',
        pathtypes: [
            new \core\router\schema\parameters\path_parameter(
                name: 'contextId',
                type: param::INT,
                description: 'The Moodle context ID.',
            ),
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
        int $contextId,
    ): payload_response {
        $context = \context_helper::instance_by_id($contextId);
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        // The router has already validated the required query parameter.
        $sourcecourseid = (int)$request->getQueryParams()['sourceCourseId'];

        return new payload_response(
            payload: $this->selectionservice->get_importable_sources_for_course($contextId, $sourcecourseid),
            request: $request,
            response: $response,
        );
    }

    /**
     * Save the selected source IDs for a context.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param int $contextid The Moodle context ID.
     * @return payload_response
     */
    #[route(
        path: '/contexts/{contextId}/source-selections',
        method: ['PUT'],
        title: 'Save the source selection for a context',
        description: 'Persists the comma-separated list of source IDs selected for this context and the subset of them whose '
            . 'complete content is used instead of searching them.',
        pathtypes: [
            new \core\router\schema\parameters\path_parameter(
                name: 'contextId',
                type: param::INT,
                description: 'The Moodle context ID.',
            ),
        ],
        requestbody: new \core\router\schema\request_body(
            content: new payload_response_type(
                schema: new schema_object([
                    'selectedSourceIds' => new scalar_type(param::SEQUENCE),
                    'fullSourceIds' => new scalar_type(param::SEQUENCE),
                ]),
            ),
        ),
        responses: [
            new \core\router\schema\response\response(
                statuscode: 200,
                description: 'OK',
            ),
        ],
    )]
    #[scopeset(new \local_ai_content\route\scope\source\read(), new \local_ai_content\route\scope\source\write())]
    public function save_source_selection(
        ServerRequestInterface $request,
        ResponseInterface $response,
        int $contextId,
    ): payload_response {
        $context = \context_helper::instance_by_id($contextId);
        $this->accessguard->require_use_access($context);
        $this->accessguard->require_capability('local/ai_content:selectsources', $context);

        $body = (array)$request->getParsedBody();
        $selectedsourceids = clean_param((string)($body['selectedSourceIds'] ?? ''), PARAM_SEQUENCE);
        // Optional, without it all selected sources are searched.
        $fullsourceids = clean_param((string)($body['fullSourceIds'] ?? ''), PARAM_SEQUENCE);

        return new payload_response(
            payload: $this->selectionservice->save_selection($contextId, $selectedsourceids, $fullsourceids),
            request: $request,
            response: $response,
        );
    }
}
