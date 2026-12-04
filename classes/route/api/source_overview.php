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
use local_ai_content\local\source_management_service;
use local_ai_content\route\parameters\path_context;
use local_ai_content\route\schema\source_overview_schema;
use local_ai_content\route\schema\typed_scalar;
use local_ai_content\route\scope\source\read;
use local_ai_content\route\scope\source\write;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for the source overview of a course, the singleton resource behind the source management page.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_overview {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
        /** @var source_management_service Service behind the source management. */
        private readonly source_management_service $managementservice,
    ) {
    }

    /**
     * Return the source overview of a course.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @return payload_response The source overview.
     */
    #[route(
        path: '/contexts/{contextId}/source-overview',
        method: ['GET'],
        title: 'Get the source overview of a course',
        description: 'Returns the activities and documents managed in the course with their sharing and indexing states.',
        pathtypes: [new path_context()],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_overview_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_source_overview(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);

        return new payload_response(
            payload: $this->managementservice->get_overview($coursecontext),
            request: $request,
            response: $response,
        );
    }

    /**
     * Share activities and documents of the source overview with AI or stop sharing them.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @return payload_response The updated source overview.
     */
    #[route(
        path: '/contexts/{contextId}/source-overview',
        method: ['PATCH'],
        title: 'Update the source overview of a course',
        description: 'Sets whether the given activities and documents are shared with AI. Activities never shared before get '
            . 'a source. Either all or none of the changes are applied. Activities and documents not listed are not changed.',
        pathtypes: [new path_context()],
        requestbody: new request_body(
            content: new payload_response_type(schema: new schema_object(content: [
                'modules' => new array_of_things(thingtype: new schema_object(content: [
                    'cmId' => new typed_scalar(param::INT, 'The id of the course module.', required: true),
                    'enabled' => new typed_scalar(param::BOOL, 'Whether the activity is shared with AI.', required: true),
                ])),
                'documents' => new array_of_things(thingtype: new schema_object(content: [
                    'id' => new typed_scalar(param::INT, 'The id of the document source.', required: true),
                    'enabled' => new typed_scalar(param::BOOL, 'Whether the document is shared with AI.', required: true),
                ])),
            ])),
            required: true,
        ),
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_overview_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function update_source_overview(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);
        $body = (array) $request->getParsedBody();

        // Both lists are optional, e.g. only documents are changed.
        $this->managementservice->set_sources_enabled(
            $coursecontext,
            $this->get_enabled_states($body['modules'] ?? [], 'modules', 'cmId'),
            $this->get_enabled_states($body['documents'] ?? [], 'documents', 'id'),
        );

        return new payload_response(
            payload: $this->managementservice->get_overview($coursecontext),
            request: $request,
            response: $response,
        );
    }

    /**
     * Read the requested sharing states of activities or documents from the request body.
     *
     * @param array $entries The entries of the request body, each with an id and whether it is shared.
     * @param string $field The name of the list in the request body.
     * @param string $idfield The name of the id in the entries.
     * @return array<int, bool> Whether to share the activities or documents, indexed by their id.
     * @throws validation_failed_exception If an entry has no id or no sharing state.
     */
    private function get_enabled_states(array $entries, string $field, string $idfield): array {
        $states = [];
        foreach ($entries as $entry) {
            foreach ([$idfield, 'enabled'] as $key) {
                if (!isset($entry[$key])) {
                    throw new validation_failed_exception("{$field}.{$key}", validation_failed_exception::CODE_REQUIRED);
                }
            }
            // The router has validated the boolean, but not cleaned it inside the list.
            $states[(int) $entry[$idfield]] = clean_param($entry['enabled'], PARAM_BOOL) === 1;
        }
        return $states;
    }
}

