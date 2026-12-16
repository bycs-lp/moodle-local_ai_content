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
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection_tree_builder::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(selectable_source::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(selectable_source_groups::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection_overview::class)]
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

        $this->assertCount(1, $groups->globaldocuments);
        $this->assertSame($globalsource->get_id(), $groups->globaldocuments[0]->id);
        $this->assertSame([], $groups->courseactivities);
        $this->assertSame([], $groups->externalsources);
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

        $entries = array_column($groups->globaldocuments, null, 'id');
        if ($expectedmodes === []) {
            $this->assertArrayNotHasKey($globalsource->get_id(), $entries);
        } else {
            $this->assertSame($expectedmodes, $entries[$globalsource->get_id()]->modes);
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

        $this->assertCount(1, $groups->globaldocuments);
        $this->assertSame($expected, $groups->globaldocuments[0]->outdated);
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

        $external = array_column($groups->externalsources, null, 'id');
        $this->assertEqualsCanonicalizing([$othermodule->get_id(), $otherdocument->get_id()], array_keys($external));
        $this->assertSame('Other course', $external[$othermodule->get_id()]->origin);
        $this->assertSame('Other course', $external[$otherdocument->get_id()]->origin);
        $this->assertSame(get_string('modulename', 'mod_page'), $external[$othermodule->get_id()]->typename);
        $this->assertNotSame('', $external[$othermodule->get_id()]->iconurl);
        $this->assertSame([$owndocument->get_id()], array_column($groups->coursedocuments, 'id'));
    }

    /**
     * Ensure only existing, accessible sources selectable with the requested mode are stored and the stored selection is
     * returned.
     */
    public function test_save_selection_drops_invalid_ids(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course();
        $user = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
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
        // The user is not enrolled in the other course, so the source is not accessible.
        $inaccessible = $generator->create_source(['contextid' => \context_course::instance($othercourse->id)->id]);
        $generator->create_model_index(['sourceid' => $inaccessible->get_id()]);
        $nonexistentid = $inaccessible->get_id() + 1000;

        $requested = [
            $nonexistentid => source_selection_store::MODE_SEARCH,
            $inaccessible->get_id() => source_selection_store::MODE_SEARCH,
            $disabled->get_id() => source_selection_store::MODE_FULL,
            $notindexedsearch->get_id() => source_selection_store::MODE_SEARCH,
            $notindexedfull->get_id() => source_selection_store::MODE_FULL,
            $valid->get_id() => source_selection_store::MODE_SEARCH,
        ];
        $service = \core\di::get(source_selection_service::class);
        $saved = $service->save_selection($coursecontext, $requested);

        $expected = [
            $valid->get_id() => source_selection_store::MODE_SEARCH,
            $notindexedfull->get_id() => source_selection_store::MODE_FULL,
        ];
        $this->assertSame($expected, $saved->modes);
        $this->assertSame($expected, $service->get_selection($coursecontext->id)->modes);
    }

    /**
     * Ensure an empty selection clears the stored selection.
     */
    public function test_save_selection_with_empty_selection_clears_selection(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $contextid = \context_system::instance()->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source(['contextid' => $contextid]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);
        $service = \core\di::get(source_selection_service::class);
        $service->save_selection(\context_system::instance(), [$source->get_id() => source_selection_store::MODE_SEARCH]);

        $saved = $service->save_selection(\context_system::instance(), []);

        $this->assertSame([], $saved->modes);
        $this->assertSame([], $service->get_selection($contextid)->modes);
    }

    /**
     * Ensure an unknown selection mode is rejected and the stored selection is kept.
     */
    public function test_save_selection_with_unknown_mode(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $contextid = \context_system::instance()->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source(['contextid' => $contextid]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);
        $service = \core\di::get(source_selection_service::class);
        $service->save_selection(\context_system::instance(), [$source->get_id() => source_selection_store::MODE_SEARCH]);

        try {
            $service->save_selection(\context_system::instance(), [$source->get_id() => 'unknown']);
            $this->fail('An unknown mode must be rejected.');
        } catch (\local_ai_content\exception\validation_failed_exception) {
            $this->assertSame(
                [$source->get_id() => source_selection_store::MODE_SEARCH],
                $service->get_selection($contextid)->modes
            );
        }
    }

    /**
     * Ensure a user who may not change the selection cannot save it.
     */
    public function test_save_selection_without_capability(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'student'));

        $this->expectException(\core\exception\access_denied_exception::class);
        \core\di::get(source_selection_service::class)->save_selection(\context_course::instance($course->id), []);
    }

    /**
     * Ensure a submitted selection is parsed into the requested modes indexed by source id.
     */
    public function test_parse_selection(): void {
        $parsed = \core\di::get(source_selection_service::class)->parse_selection([
            ['id' => 5, 'mode' => 'full'],
            ['id' => 3, 'mode' => 'search'],
        ]);

        $this->assertSame([5 => 'full', 3 => 'search'], $parsed);
        $this->assertSame([], \core\di::get(source_selection_service::class)->parse_selection([]));
    }

    /**
     * Data provider for test_parse_selection_invalid.
     *
     * @return array Datasets with the malformed selection, the field and the code of the validation failure.
     */
    public static function parse_selection_invalid_provider(): array {
        $required = \local_ai_content\exception\validation_failed_exception::CODE_REQUIRED;
        $invalid = \local_ai_content\exception\validation_failed_exception::CODE_INVALID;
        return [
            'missing' => ['selection' => null, 'field' => 'selectedSources', 'code' => $required],
            'no list' => ['selection' => 'abc', 'field' => 'selectedSources', 'code' => $invalid],
            'object' => ['selection' => ['a' => ['id' => 1, 'mode' => 'full']], 'field' => 'selectedSources', 'code' => $invalid],
            'entry no object' => ['selection' => [1], 'field' => 'selectedSources', 'code' => $invalid],
            'missing id' => ['selection' => [['mode' => 'full']], 'field' => 'selectedSources.id', 'code' => $required],
            'missing mode' => ['selection' => [['id' => 1]], 'field' => 'selectedSources.mode', 'code' => $required],
            'id no integer' => ['selection' => [['id' => '1', 'mode' => 'full']], 'field' => 'selectedSources.id',
                'code' => $invalid],
            'id not positive' => ['selection' => [['id' => 0, 'mode' => 'full']], 'field' => 'selectedSources.id',
                'code' => $invalid],
            'unknown mode' => ['selection' => [['id' => 1, 'mode' => 'x']], 'field' => 'selectedSources.mode', 'code' => $invalid],
        ];
    }

    /**
     * Ensure malformed selections are rejected with the failed field.
     *
     * @param mixed $selection The malformed selection.
     * @param string $field The field reported as invalid.
     * @param string $code The code of the validation failure.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('parse_selection_invalid_provider')]
    public function test_parse_selection_invalid(mixed $selection, string $field, string $code): void {
        try {
            \core\di::get(source_selection_service::class)->parse_selection($selection);
            $this->fail('A malformed selection must be rejected.');
        } catch (\local_ai_content\exception\validation_failed_exception $exception) {
            $this->assertSame($field, $exception->field);
            $this->assertSame($code, $exception->failurecode);
        }
    }

    /**
     * Data provider for test_get_selection_overview.
     *
     * @return array Datasets with the role of the user in the course, whether the user may change the selection and whether
     *  the user may manage the sources of the course.
     */
    public static function get_selection_overview_provider(): array {
        return [
            'teacher' => ['role' => 'editingteacher', 'expectedcanselect' => true, 'expectedcanmanage' => true],
            'student' => ['role' => 'student', 'expectedcanselect' => false, 'expectedcanmanage' => false],
        ];
    }

    /**
     * Ensure the overview contains the selection, whether the user may change it, the warning lengths and whether the user
     * may manage the sources.
     *
     * @param string $role The role of the user in the course.
     * @param bool $expectedcanselect Whether the user may change the selection.
     * @param bool $expectedcanmanage Whether the user may manage the sources of the course.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('get_selection_overview_provider')]
    public function test_get_selection_overview(string $role, bool $expectedcanselect, bool $expectedcanmanage): void {
        $this->resetAfterTest();
        set_config('fullcontentwarnchars', 3000, 'local_ai_content');
        set_config('fullcontenttotalwarnchars', 9000, 'local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source(['contextid' => $coursecontext->id]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);
        $service = \core\di::get(source_selection_service::class);
        $this->setAdminUser();
        $service->save_selection($coursecontext, [$source->get_id() => source_selection_store::MODE_SEARCH]);
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, $role));

        $overview = $service->get_selection_overview($coursecontext);

        $this->assertSame($expectedcanselect, $overview->canselect);
        $this->assertSame([$source->get_id() => source_selection_store::MODE_SEARCH], $overview->selection->modes);
        $this->assertSame([$source->get_id()], array_map(
            static fn(selectable_source $entry): int => $entry->id,
            $overview->groups->coursedocuments
        ));
        $this->assertSame(3000, $overview->fullcontentwarnchars);
        $this->assertSame(9000, $overview->fullcontenttotalwarnchars);
        $this->assertSame($expectedcanmanage, $overview->canmanagesources);
    }
}
