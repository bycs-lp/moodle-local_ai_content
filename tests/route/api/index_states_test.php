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

use GuzzleHttp\Psr7\Utils;
use local_ai_content\tests\route\api_route_testcase;
use Psr\Http\Message\ResponseInterface;

/**
 * Tests for the routes of the index states of the sources of a course.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(index_states::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\local\sort_order::class)]
final class index_states_test extends api_route_testcase {
    /** @var int The id of the course context. */
    private int $contextid;

    /** @var int[] Ids of the shared document sources of the course, ascending. */
    private array $sourceids = [];

    /** @var int Id of a document source of the course which is not shared. */
    private int $disabledsourceid;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $this->add_class_routes_to_route_loader(index_states::class);

        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $this->contextid = \core\context\course::instance($course->id)->id;
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        for ($i = 0; $i < 3; $i++) {
            $this->sourceids[] = $aicontentgenerator->create_source(['contextid' => $this->contextid])->get_id();
        }
        $this->disabledsourceid = $aicontentgenerator->create_source(['contextid' => $this->contextid, 'enabled' => false])
            ->get_id();
        $this->setUser($generator->create_and_enrol($course, 'editingteacher'));
    }

    /**
     * Send a POST request indexing sources.
     *
     * @param array $body The request body.
     * @return ResponseInterface The response.
     */
    private function post_index_states(array $body): ResponseInterface {
        return $this->process_api_request(
            'POST',
            "/contexts/{$this->contextid}/index-states",
            body: Utils::streamFor(json_encode($body)),
        );
    }

    /**
     * The index states of the shared sources are paginated and sorted.
     */
    public function test_get_index_states(): void {
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/index-states?pagesize=2&sort=-sourceid");

        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertSame([$this->sourceids[2], $this->sourceids[1]], array_column($payload->items, 'sourceId'));
        $this->assertSame(3, $payload->pagination->totalItems);
        $this->assertSame(2, $payload->pagination->pageSize);

        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/index-states?page=2&pagesize=2");
        $this->assertSame([$this->sourceids[2]], array_column($this->decode_response($response)->items, 'sourceId'));
    }

    /**
     * Data provider for test_index_sources_with_invalid_request.
     *
     * @return array Datasets with the request body (null for the disabled source) and the expected status.
     */
    public static function index_sources_with_invalid_request_provider(): array {
        return [
            'missing source ids' => ['sourceids' => [], 'status' => 422],
            'disabled source' => ['sourceids' => null, 'status' => 422],
            'unknown source' => ['sourceids' => [-1], 'status' => 404],
        ];
    }

    /**
     * Requests without source ids or with sources which cannot be indexed are rejected.
     *
     * @param ?array $sourceids The source ids to index, null for the disabled source, empty to omit the field.
     * @param int $status The expected HTTP status.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('index_sources_with_invalid_request_provider')]
    public function test_index_sources_with_invalid_request(?array $sourceids, int $status): void {
        $sourceids ??= [$this->disabledsourceid];
        $body = empty($sourceids) ? ['other' => 1] : ['sourceIds' => $sourceids];

        $response = $this->post_index_states($body);

        $this->assert_valid_response($response, $status);
    }
}
