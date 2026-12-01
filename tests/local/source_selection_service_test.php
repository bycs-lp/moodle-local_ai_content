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

/**
 * Tests for the source selection service.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection_service::class)]
final class source_selection_service_test extends \advanced_testcase {
    /**
     * Ensure non-course contexts still include global documents.
     */
    public function test_get_grouped_sources_for_system_context_includes_global_documents(): void {
        $this->resetAfterTest();
        $this->setAdminUser();

        $globalsource = new source();
        $globalsource->set_contextid(\context_system::instance()->id);
        $globalsource->set_sourcetype(source::TYPE_DOCUMENT);
        $globalsource->set_name('Global source');
        $globalsource->set_enabled(true);
        $globalsource->store();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $generator->create_model_index(['sourceid' => $globalsource->get_id()]);

        $groups = \core\di::get(source_selection_service::class)->get_grouped_sources_for_context(\context_system::instance()->id);

        $this->assertArrayHasKey('globalDocuments', $groups);
        $this->assertArrayHasKey('courseActivities', $groups);
        $this->assertArrayHasKey('externalSources', $groups);
        $this->assertCount(1, $groups['globalDocuments']);
        $this->assertEquals($globalsource->get_id(), (int)$groups['globalDocuments'][0]['id']);
        $this->assertSame([], $groups['courseActivities']);
        $this->assertSame([], $groups['externalSources']);
    }

    /**
     * Data provider for test_selectable_modes_of_global_sources.
     *
     * @return array Datasets with source type, enabled flag, statuses of the model indexes and expected selection modes.
     */
    public static function selectable_modes_of_global_sources_provider(): array {
        $full = source_selection_store::MODE_FULL;
        $search = source_selection_store::MODE_SEARCH;
        return [
            'document_indexed' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => true,
                'indexstatuses' => [model_index::STATUS_INDEXED],
                'expectedmodes' => [$full, $search],
            ],
            'document_not_indexed' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => true,
                'indexstatuses' => [],
                'expectedmodes' => [$full],
            ],
            'document_running' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => true,
                'indexstatuses' => [model_index::STATUS_RUNNING],
                'expectedmodes' => [$full],
            ],
            'document_failed' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => true,
                'indexstatuses' => [model_index::STATUS_FAILED],
                'expectedmodes' => [$full],
            ],
            'document_indexed_with_one_of_two_models' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => true,
                'indexstatuses' => [model_index::STATUS_FAILED, model_index::STATUS_INDEXED],
                'expectedmodes' => [$full, $search],
            ],
            'document_indexed_but_disabled' => [
                'sourcetype' => source::TYPE_DOCUMENT,
                'enabled' => false,
                'indexstatuses' => [model_index::STATUS_INDEXED],
                'expectedmodes' => [],
            ],
            'external_not_indexed_by_moodle' => [
                'sourcetype' => source::TYPE_EXTERNAL,
                'enabled' => true,
                'indexstatuses' => [],
                'expectedmodes' => [$search],
            ],
        ];
    }

    /**
     * Ensure only enabled sources are offered, with the complete content for Moodle sources and searching for sources
     * indexed with at least one embedding model or external sources.
     *
     * @param string $sourcetype The source type.
     * @param bool $enabled Whether the source is enabled.
     * @param string[] $indexstatuses The statuses of the indexes of the source, one index per embedding model.
     * @param string[] $expectedmodes The expected selection modes, empty if the source is not expected to be offered.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('selectable_modes_of_global_sources_provider')]
    public function test_selectable_modes_of_global_sources(
        string $sourcetype,
        bool $enabled,
        array $indexstatuses,
        array $expectedmodes,
    ): void {
        $this->resetAfterTest();
        $this->setAdminUser();

        $globalsource = new source();
        $globalsource->set_contextid(\context_system::instance()->id);
        $globalsource->set_sourcetype($sourcetype);
        $globalsource->set_name('Global source');
        $globalsource->set_enabled($enabled);
        $globalsource->store();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        foreach ($indexstatuses as $i => $status) {
            $generator->create_model_index([
                'sourceid' => $globalsource->get_id(),
                'embeddingmodel' => 'model-' . $i,
                'status' => $status,
            ]);
        }

        $groups = \core\di::get(source_selection_service::class)->get_grouped_sources_for_context(\context_system::instance()->id);

        $entries = array_column($groups['globalDocuments'], null, 'id');
        if ($expectedmodes === []) {
            $this->assertArrayNotHasKey($globalsource->get_id(), $entries);
        } else {
            $this->assertSame($expectedmodes, $entries[$globalsource->get_id()]['modes']);
        }
    }

    /**
     * Data provider for test_outdated_flag_follows_index_of_current_model.
     *
     * @return array Datasets with the statuses of the indexes per model and the expected outdated flag.
     */
    public static function outdated_flag_follows_index_of_current_model_provider(): array {
        return [
            'current_model_indexed' => [
                'indexstatuses' => ['model-a' => model_index::STATUS_INDEXED],
                'expected' => false,
            ],
            'current_model_outdated' => [
                'indexstatuses' => ['model-a' => model_index::STATUS_OUTDATED],
                'expected' => true,
            ],
            'only_other_model_outdated' => [
                'indexstatuses' => ['model-a' => model_index::STATUS_INDEXED, 'model-b' => model_index::STATUS_OUTDATED],
                'expected' => false,
            ],
        ];
    }

    /**
     * Ensure a source is flagged as outdated if its index for the embedding model of the current user is outdated.
     *
     * @param string[] $indexstatuses The statuses of the indexes of the source by embedding model.
     * @param bool $expected Whether the source is expected to be flagged as outdated.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('outdated_flag_follows_index_of_current_model_provider')]
    public function test_outdated_flag_follows_index_of_current_model(array $indexstatuses, bool $expected): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $resolver = $this->createMock(embedding_model_resolver::class);
        $resolver->method('get_current_model')->willReturn('model-a');
        \core\di::set(embedding_model_resolver::class, $resolver);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $globalsource = $generator->create_source(['contextid' => \context_system::instance()->id]);
        foreach ($indexstatuses as $model => $status) {
            $generator->create_model_index([
                'sourceid' => $globalsource->get_id(),
                'embeddingmodel' => $model,
                'status' => $status,
            ]);
        }

        $groups = \core\di::get(source_selection_service::class)->get_grouped_sources_for_context(\context_system::instance()->id);

        $this->assertCount(1, $groups['globalDocuments']);
        $this->assertSame($expected, $groups['globalDocuments'][0]['outdated']);
    }

    /**
     * The selection modes of several sources are determined together, each source gets its own modes.
     */
    public function test_get_selectable_modes_for_sources(): void {
        $this->resetAfterTest();
        $contextid = \context_system::instance()->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $indexed = $generator->create_source(['contextid' => $contextid]);
        $generator->create_model_index(['sourceid' => $indexed->get_id()]);
        $failed = $generator->create_source(['contextid' => $contextid]);
        $generator->create_model_index(['sourceid' => $failed->get_id(), 'status' => model_index::STATUS_FAILED]);
        $disabled = $generator->create_source(['contextid' => $contextid, 'enabled' => false]);
        $generator->create_model_index(['sourceid' => $disabled->get_id()]);
        $external = $generator->create_source(['contextid' => $contextid, 'sourcetype' => source::TYPE_EXTERNAL]);

        $modes = \core\di::get(source_selection_service::class)
            ->get_selectable_modes_for_sources([$indexed, $failed, $disabled, $external]);

        $full = source_selection_store::MODE_FULL;
        $search = source_selection_store::MODE_SEARCH;
        $this->assertSame([
            $indexed->get_id() => [$full, $search],
            $failed->get_id() => [$full],
            $disabled->get_id() => [],
            $external->get_id() => [$search],
        ], $modes);
    }

    /**
     * Selected sources of other courses are listed as external sources with the name of their course as origin, the
     * sources of the own course are not.
     */
    public function test_get_grouped_sources_lists_selected_sources_of_other_courses(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course(['fullname' => 'Other course']);
        $user = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $this->getDataGenerator()->enrol_user($user->id, $othercourse->id, 'student');
        $this->setUser($user);
        $page = $this->getDataGenerator()->create_module('page', ['course' => $othercourse->id]);
        $coursecontextid = \context_course::instance($course->id)->id;
        $othercoursecontextid = \context_course::instance($othercourse->id)->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $othermodule = $generator->create_source([
            'contextid' => $othercoursecontextid,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $page->cmid,
        ]);
        $otherdocument = $generator->create_source(['contextid' => $othercoursecontextid]);
        $owndocument = $generator->create_source(['contextid' => $coursecontextid]);
        $full = source_selection_store::MODE_FULL;
        \core\di::get(source_selection_store::class)->set_selection_for_context($coursecontextid, [
            $othermodule->get_id() => $full,
            $otherdocument->get_id() => $full,
            $owndocument->get_id() => $full,
        ]);

        $groups = \core\di::get(source_selection_service::class)->get_grouped_sources_for_context($coursecontextid);

        $external = array_column($groups['externalSources'], null, 'id');
        $this->assertEqualsCanonicalizing([$othermodule->get_id(), $otherdocument->get_id()], array_keys($external));
        $this->assertSame('Other course', $external[$othermodule->get_id()]['origin']);
        $this->assertSame('Other course', $external[$otherdocument->get_id()]['origin']);
        $this->assertSame(get_string('modulename', 'mod_page'), $external[$othermodule->get_id()]['typeName']);
        $this->assertNotSame('', $external[$othermodule->get_id()]['iconUrl']);
        $this->assertSame([(int) $owndocument->get_id()], array_map('intval', array_column($groups['courseDocuments'], 'id')));
    }

    /**
     * Ensure only existing, accessible sources selectable with the requested mode are stored and the stored selection is
     * returned.
     */
    public function test_save_selection_drops_invalid_ids(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $user = $this->getDataGenerator()->create_user();
        $this->setUser($user);
        $systemcontextid = \context_system::instance()->id;
        $coursecontext = \context_course::instance($course->id);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');

        $valid = $generator->create_source(['contextid' => $systemcontextid]);
        $generator->create_model_index(['sourceid' => $valid->get_id()]);
        // Sources without index can only be selected with their complete content.
        $notindexedsearch = $generator->create_source(['contextid' => $systemcontextid]);
        $notindexedfull = $generator->create_source(['contextid' => $systemcontextid]);
        $disabled = $generator->create_source(['contextid' => $systemcontextid, 'enabled' => false]);
        $generator->create_model_index(['sourceid' => $disabled->get_id()]);
        // The user is not enrolled in the course, so the source is not accessible.
        $inaccessible = $generator->create_source(['contextid' => $coursecontext->id]);
        $generator->create_model_index(['sourceid' => $inaccessible->get_id()]);
        $nonexistentid = $inaccessible->get_id() + 1000;

        $requested = implode(',', [
            $nonexistentid,
            $inaccessible->get_id(),
            $disabled->get_id(),
            $notindexedsearch->get_id(),
            $notindexedfull->get_id(),
            $valid->get_id(),
        ]);
        $requestedfull = implode(',', [$disabled->get_id(), $notindexedfull->get_id()]);
        $service = \core\di::get(source_selection_service::class);
        $saved = $service->save_selection($coursecontext->id, $requested, $requestedfull);

        $expected = [
            'selectedSourceIds' => $valid->get_id() . ',' . $notindexedfull->get_id(),
            'fullSourceIds' => (string)$notindexedfull->get_id(),
        ];
        $this->assertSame($expected, $saved);
        $this->assertSame($expected, $service->get_selection($coursecontext->id));
    }

    /**
     * Ensure an empty selection clears the stored selection.
     */
    public function test_save_selection_with_empty_string_clears_selection(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $contextid = \context_system::instance()->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source(['contextid' => $contextid]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);
        $service = \core\di::get(source_selection_service::class);
        $service->save_selection($contextid, (string)$source->get_id());

        $saved = $service->save_selection($contextid, '');

        $expected = ['selectedSourceIds' => '', 'fullSourceIds' => ''];
        $this->assertSame($expected, $saved);
        $this->assertSame($expected, $service->get_selection($contextid));
    }
}
