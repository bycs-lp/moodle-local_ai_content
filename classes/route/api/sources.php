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
use core\router\response\empty_response;
use core\router\route;
use core\router\schema\objects\schema_object;
use core\router\schema\request_body;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use core\router\util;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\local\access_guard;
use local_ai_content\local\sort_order;
use local_ai_content\local\source;
use local_ai_content\local\source_management_service;
use local_ai_content\route\parameters\path_context;
use local_ai_content\route\parameters\path_source;
use local_ai_content\route\parameters\query_page;
use local_ai_content\route\parameters\query_pagesize;
use local_ai_content\route\parameters\query_sort;
use local_ai_content\route\schema\collection_schema;
use local_ai_content\route\schema\source_schema;
use local_ai_content\route\schema\typed_scalar;
use local_ai_content\route\scope\source\read;
use local_ai_content\route\scope\source\write;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * REST API routes for the single sources managed in a course: its activity and document sources and the global documents.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class sources {
    /** @var int Default number of chunks per page of the indexed chunks, about 45000 characters. */
    private const DEFAULT_CHUNK_PAGESIZE = 50;

    /** @var int Maximum number of chunks per page of the indexed chunks. */
    private const MAX_CHUNK_PAGESIZE = 100;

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
     * Create a document source.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @return payload_response The created document source.
     */
    #[route(
        path: '/contexts/{contextId}/sources',
        method: ['POST'],
        title: 'Create a document source',
        description: 'Creates a document source in the course or, as global document, in the site and shares it with AI. '
            . 'Activity sources are created by sharing the activity in the source overview instead. Every request '
            . 'creates another document.',
        pathtypes: [new path_context()],
        requestbody: new request_body(
            content: new payload_response_type(schema: new schema_object(content: [
                'scope' => new typed_scalar(
                    param::ALPHA,
                    'Where the document belongs to: the course or, with the capability to manage global sources, the site.',
                    required: true,
                    enum: [source_management_service::SCOPE_COURSE, source_management_service::SCOPE_GLOBAL],
                ),
                'name' => new typed_scalar(param::RAW, 'The name of the document, stored as plain text.', required: true),
                'description' => new typed_scalar(param::RAW, 'The description of the document, empty by default.'),
                'content' => new typed_scalar(
                    param::RAW,
                    'The plain text content of the document, empty by default. Must be empty if draftItemId is given.',
                ),
                'draftItemId' => new typed_scalar(
                    param::INT,
                    'The draft area of the current user containing the file to create the document from, e.g. uploaded '
                        . 'with the file picker. Its text is extracted when the document is indexed.',
                ),
            ])),
            required: true,
        ),
        responses: [
            new response(statuscode: 201, description: 'Created', content: [
                new json_media_type(schema: new source_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function create_source(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);
        $body = (array) $request->getParsedBody();
        foreach (['scope', 'name'] as $field) {
            if (!isset($body[$field]) || trim((string) $body[$field]) === '') {
                throw new validation_failed_exception($field, validation_failed_exception::CODE_REQUIRED);
            }
        }

        $documentsource = $this->managementservice->create_document(
            $coursecontext,
            (string) $body['scope'],
            clean_param((string) $body['name'], PARAM_TEXT),
            // Description, content and file are optional.
            (string) ($body['description'] ?? ''),
            (string) ($body['content'] ?? ''),
            isset($body['draftItemId']) ? (int) $body['draftItemId'] : null,
        );

        $location = util::get_path_for_callable([self::class, 'get_source'], [
            'contextId' => $context->id,
            'sourceId' => $documentsource->get_id(),
        ]);
        return new payload_response(
            payload: $this->managementservice->get_source_item($coursecontext, $documentsource),
            request: $request,
            response: $response->withStatus(201)->withHeader('Location', $location->out(false)),
        );
    }

    /**
     * Return one source of the source management of a course.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @param source $source The source.
     * @return payload_response The source.
     */
    #[route(
        path: '/contexts/{contextId}/sources/{sourceId}',
        method: ['GET'],
        title: 'Get a source',
        description: 'Returns an activity or document source of the course or a global document.',
        pathtypes: [new path_context(), new path_source()],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_source(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
        source $source,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);

        return new payload_response(
            payload: $this->managementservice->get_source_item($coursecontext, $source),
            request: $request,
            response: $response,
        );
    }

    /**
     * Update a document source.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @param source $source The source.
     * @return payload_response The updated source.
     */
    #[route(
        path: '/contexts/{contextId}/sources/{sourceId}',
        method: ['PATCH'],
        title: 'Update a document source',
        description: 'Updates the given fields of a document source of the course or of a global document, fields not given '
            . 'are kept. The fields of activity sources are read from the activity and cannot be changed.',
        pathtypes: [new path_context(), new path_source()],
        requestbody: new request_body(
            content: new payload_response_type(schema: new schema_object(content: [
                'name' => new typed_scalar(param::RAW, 'The name of the document, stored as plain text.', required: true),
                'description' => new typed_scalar(param::RAW, 'The description of the document.', required: true),
                'content' => new typed_scalar(
                    param::RAW,
                    'The plain text content of the document. The content of a document created from a file cannot be changed.',
                    required: true,
                ),
                'draftItemId' => new typed_scalar(
                    param::INT,
                    'The draft area of the current user containing the new file of the document, which replaces the content.',
                ),
            ])),
            required: true,
        ),
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new source_schema()),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function update_source(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
        source $source,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);
        $body = (array) $request->getParsedBody();
        if (isset($body['name']) && trim((string) $body['name']) === '') {
            throw new validation_failed_exception('name', validation_failed_exception::CODE_REQUIRED);
        }

        // Fields missing in the request body are kept.
        $this->managementservice->update_document(
            $coursecontext,
            $source,
            isset($body['name']) ? clean_param((string) $body['name'], PARAM_TEXT) : null,
            isset($body['description']) ? (string) $body['description'] : null,
            isset($body['content']) ? (string) $body['content'] : null,
            isset($body['draftItemId']) ? (int) $body['draftItemId'] : null,
        );

        return new payload_response(
            payload: $this->managementservice->get_source_item($coursecontext, $source),
            request: $request,
            response: $response,
        );
    }

    /**
     * Delete a document source.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @param source $source The source.
     * @return ResponseInterface The empty response.
     */
    #[route(
        path: '/contexts/{contextId}/sources/{sourceId}',
        method: ['DELETE'],
        title: 'Delete a document source',
        description: 'Deletes a document source of the course or a global document together with its selections and its '
            . 'index. Activity sources cannot be deleted, they stop being shared in the source overview instead.',
        pathtypes: [new path_context(), new path_source()],
        responses: [new empty_response()],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read(), new write())]
    public function delete_source(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
        source $source,
    ): ResponseInterface {
        $coursecontext = $this->accessguard->require_manage_access($context);

        $this->managementservice->delete_document($coursecontext, $source);

        return $response->withStatus(204);
    }

    /**
     * Return one page of the chunks of a source as they are stored in the vector store.
     *
     * @param ServerRequestInterface $request The request.
     * @param ResponseInterface $response The response.
     * @param \core\context $context The context of the course or of an activity in it.
     * @param source $source The source.
     * @return payload_response The chunks of the page and the pagination.
     */
    #[route(
        path: '/contexts/{contextId}/sources/{sourceId}/indexed-chunks',
        method: ['GET'],
        title: 'Get the indexed chunks of a source',
        description: 'Returns the chunks of a source as they are stored in the vector store, sorted by their position in the '
            . 'content. The overlap of each chunk with its predecessor is removed, so the joined contents result in the '
            . 'searchable text.',
        pathtypes: [new path_context(), new path_source()],
        queryparams: [
            new query_page(),
            new query_pagesize(self::DEFAULT_CHUNK_PAGESIZE, self::MAX_CHUNK_PAGESIZE),
            new query_sort(['chunk'], 'chunk'),
        ],
        responses: [
            new response(statuscode: 200, description: 'OK', content: [
                new json_media_type(schema: new collection_schema(new schema_object(content: [
                    'chunk' => new typed_scalar(param::INT, 'The position of the chunk in the content, starting at 1.'),
                    'content' => new typed_scalar(param::RAW, 'The text of the chunk without the overlap.'),
                ]))),
            ]),
        ],
        requirelogin: new require_login(requirelogin: true),
    )]
    #[scopeset(new read())]
    public function get_indexed_chunks(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \core\context $context,
        source $source,
    ): payload_response {
        $coursecontext = $this->accessguard->require_manage_access($context);
        $params = $request->getQueryParams();
        // The chunks can only be read in content order, so the sort order is only validated.
        new sort_order((string) $params['sort'], ['chunk']);

        return new payload_response(
            payload: $this->managementservice->get_indexed_chunks(
                $coursecontext,
                $source,
                max(1, (int) $params['page']),
                min(max(1, (int) $params['pagesize']), self::MAX_CHUNK_PAGESIZE),
            ),
            request: $request,
            response: $response,
        );
    }
}
