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

namespace local_ai_content\local;

use local_ai_content\task\delete_vectors_adhoc;
use local_ai_manager\base_vecstore;
use local_ai_manager\local\vecstore_factory;
use local_ai_manager\local\vecstore_response;

/**
 * Tests for the source_deletion_service.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_deletion_service::class)]
final class source_deletion_service_test extends \advanced_testcase {
    /**
     * Deleting all vectors deletes the indexes, runs the queued deletions and deletes the vectors of all indexed sources,
     * but not of external ones.
     */
    public function test_delete_all_vectors(): void {
        global $DB;
        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $contextid = \context_system::instance()->id;
        $first = $generator->create_source(['contextid' => $contextid, 'vecstoreid' => 1]);
        $generator->create_model_index(['sourceid' => $first->get_id()]);
        $second = $generator->create_source(['contextid' => $contextid, 'vecstoreid' => 2]);
        $generator->create_source(['contextid' => $contextid, 'vecstoreid' => null]);
        $generator->create_source([
            'contextid' => $contextid,
            'sourcetype' => source::TYPE_EXTERNAL,
            'vecstoreid' => 2,
            'externalcollection' => 'collection',
            'externalmodel' => 'model',
        ]);
        $deletedsourceid = $second->get_id() + 100;
        \core\task\manager::queue_adhoc_task(delete_vectors_adhoc::instance(1, [$deletedsourceid]));

        $deleted = [];
        $vecstores = [];
        foreach ([1, 2] as $vecstoreid) {
            $vecstores[$vecstoreid] = $this->createMock(base_vecstore::class);
            $vecstores[$vecstoreid]->method('delete_embeddings')->willReturnCallback(
                function (?string $model, int ...$sourceids) use (&$deleted, $vecstoreid): vecstore_response {
                    $this->assertNull($model);
                    $deleted[$vecstoreid][] = $sourceids;
                    return vecstore_response::create_from_result();
                }
            );
        }
        $vecstorefactory = $this->createMock(vecstore_factory::class);
        $vecstorefactory->method('instance_exists')->willReturn(true);
        $vecstorefactory->method('get_vecstore_by_id')->willReturnCallback(fn(int $id): base_vecstore => $vecstores[$id]);
        \core\di::set(vecstore_factory::class, $vecstorefactory);

        $errors = \core\di::get(source_deletion_service::class)->delete_all_vectors();

        $this->assertSame([], $errors);
        $this->assertSame([1 => [[$deletedsourceid], [$first->get_id()]], 2 => [[$second->get_id()]]], $deleted);
        // Deleted indexes keep running indexing tasks from storing vectors afterwards.
        $this->assertSame(0, $DB->count_records('local_ai_content_index'));
    }

    /**
     * A failing vector store is reported and does not stop the deletion from the other vector stores.
     */
    public function test_delete_all_vectors_reports_failing_vecstore(): void {
        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $contextid = \context_system::instance()->id;
        $generator->create_source(['contextid' => $contextid, 'vecstoreid' => 1]);
        $second = $generator->create_source(['contextid' => $contextid, 'vecstoreid' => 2]);

        $failing = $this->createMock(base_vecstore::class);
        $failing->method('delete_embeddings')->willReturn(vecstore_response::create_from_error(500, 'unreachable', ''));
        $working = $this->createMock(base_vecstore::class);
        $working->expects($this->once())->method('delete_embeddings')->with(null, $second->get_id())
            ->willReturn(vecstore_response::create_from_result());
        $vecstorefactory = $this->createMock(vecstore_factory::class);
        $vecstorefactory->method('get_vecstore_by_id')->willReturnMap([[1, $failing], [2, $working]]);
        \core\di::set(vecstore_factory::class, $vecstorefactory);

        $errors = \core\di::get(source_deletion_service::class)->delete_all_vectors();

        $this->assertSame([1], array_keys($errors));
        $this->assertStringContainsString('unreachable', $errors[1]);
    }

    /**
     * Releasing a vector store deletes the indexes before the vectors, a failing vector store keeps the sources bound.
     */
    public function test_release_vecstore_deletes_indexes_before_vectors(): void {
        global $DB;
        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source(['contextid' => \context_system::instance()->id, 'vecstoreid' => 1]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);

        $vecstore = $this->createMock(base_vecstore::class);
        $vecstore->method('delete_embeddings')->willReturnCallback(
            function () use ($DB): vecstore_response {
                $this->assertSame(0, $DB->count_records('local_ai_content_index'));
                return vecstore_response::create_from_error(500, 'unreachable', '');
            }
        );
        $vecstorefactory = $this->createMock(vecstore_factory::class);
        $vecstorefactory->method('get_vecstore_by_id')->willReturn($vecstore);
        \core\di::set(vecstore_factory::class, $vecstorefactory);

        try {
            \core\di::get(source_deletion_service::class)->release_vecstore(1, true, true);
            $this->fail('Releasing the vector store should have failed.');
        } catch (\moodle_exception $exception) {
            $this->assertSame('error_deleteembeddingsfailed', $exception->errorcode);
        }
        // The binding is kept, so retrying deletes the vectors.
        $this->assertSame(1, source::get_record(['id' => $source->get_id()])->get_vecstoreid());
    }
}
