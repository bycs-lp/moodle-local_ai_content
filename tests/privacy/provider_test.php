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

namespace local_ai_content\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\writer;
use core_privacy\local\request\userlist;
use local_ai_content\local\model_index;
use local_ai_content\local\source;
use local_ai_content\local\source_selection_store;

/**
 * Tests for the privacy provider of local_ai_content.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Thomas Schönlein
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(provider::class)]
final class provider_test extends \core_privacy\tests\provider_testcase {
    /**
     * Test that the component is accepted as privacy compliant by the privacy manager.
     */
    public function test_component_is_compliant(): void {
        $manager = new \core_privacy\manager();
        $this->assertTrue($manager->component_is_compliant('local_ai_content'));
    }

    /**
     * Test that the cache table and the tables storing the user who modified sources, indexes and selections are declared.
     */
    public function test_metadata_declares_tables(): void {
        $collection = provider::get_metadata(new collection('local_ai_content'));
        $fields = [];
        foreach ($collection->get_collection() as $table) {
            $fields[$table->get_name()] = array_keys($table->get_privacy_fields());
        }

        $this->assertSame([
            'local_ai_content_cache' => ['contenthash', 'extractedcontent', 'timecreated'],
            'local_ai_content_sources' => ['name', 'usermodified', 'timecreated', 'timemodified'],
            'local_ai_content_index' => ['sourceid', 'embeddingmodel', 'usermodified', 'timemodified'],
            'local_ai_content_selection' => ['sourceid', 'mode', 'usermodified', 'timemodified'],
        ], $fields);
    }

    /**
     * Test that the request methods neither find, export nor delete anything, as the cache has no user reference.
     */
    public function test_request_methods_are_noops(): void {
        global $DB;
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $record = $generator->create_cache_record(['extractedcontent' => 'Student essay']);
        $systemcontext = \context_system::instance();

        $contextlist = provider::get_contexts_for_userid($user->id);
        $this->assertCount(0, $contextlist);

        $userlist = new userlist($systemcontext, 'local_ai_content');
        provider::get_users_in_context($userlist);
        $this->assertCount(0, $userlist);

        $approvedcontextlist = new approved_contextlist($user, 'local_ai_content', [$systemcontext->id]);
        provider::export_user_data($approvedcontextlist);
        $this->assertFalse(writer::with_context($systemcontext)->has_any_data());

        provider::delete_data_for_all_users_in_context($systemcontext);
        provider::delete_data_for_user($approvedcontextlist);
        $approveduserlist = new approved_userlist($systemcontext, 'local_ai_content', [$user->id]);
        provider::delete_data_for_users($approveduserlist);

        $this->assertEquals(1, $DB->count_records('local_ai_content_cache'));
        $after = $DB->get_record('local_ai_content_cache', ['id' => $record->id]);
        $this->assertEquals('Student essay', $after->extractedcontent);
    }

    /**
     * Create a course with a source modified by the given user, indexed by the user and selected by the user, and the same
     * in another course for another user.
     *
     * @param \stdClass $user The user modifying the sources, indexes and selections.
     * @param \stdClass $otheruser The user modifying them in the other course.
     * @return array{coursecontext: \context_course, othercontext: \context_course, source: source, index: model_index}
     *     The contexts of the courses, the source and the index of the user.
     */
    private function create_user_data(\stdClass $user, \stdClass $otheruser): array {
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $store = \core\di::get(source_selection_store::class);
        $result = [];
        foreach (['coursecontext' => $user, 'othercontext' => $otheruser] as $key => $owner) {
            $this->setUser($owner);
            $context = \context_course::instance($this->getDataGenerator()->create_course()->id);
            $source = $generator->create_source(['contextid' => $context->id, 'name' => 'Document']);
            $index = $generator->create_model_index(['sourceid' => $source->get_id()]);
            $store->set_selection_for_context($context->id, [$source->get_id() => source_selection_store::MODE_FULL]);
            $result[$key] = $context;
            if ($owner === $user) {
                $result['source'] = $source;
                $result['index'] = $index;
            }
        }
        $this->setUser();
        return $result;
    }

    /**
     * Assert who modified the source, the index and the selection of a context.
     *
     * @param \context $context The context.
     * @param int $userid The expected user id, 0 if anonymised.
     */
    private function assert_usermodified(\context $context, int $userid): void {
        global $DB;

        $sourceids = $DB->get_fieldset('local_ai_content_sources', 'id', ['contextid' => $context->id]);
        $this->assertNotEmpty($sourceids);
        foreach ($sourceids as $sourceid) {
            $this->assertEquals($userid, $DB->get_field('local_ai_content_sources', 'usermodified', ['id' => $sourceid]));
            $this->assertEquals($userid, $DB->get_field('local_ai_content_index', 'usermodified', ['sourceid' => $sourceid]));
        }
        $this->assertEquals($userid, $DB->get_field('local_ai_content_selection', 'usermodified', ['contextid' => $context->id]));
    }

    /**
     * The contexts and users of the sources, indexes and selections modified by a user are found.
     */
    public function test_get_contexts_and_users(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $otheruser = $this->getDataGenerator()->create_user();
        $data = $this->create_user_data($user, $otheruser);

        $this->assertEquals([$data['coursecontext']->id], provider::get_contexts_for_userid($user->id)->get_contextids());

        $userlist = new userlist($data['coursecontext'], 'local_ai_content');
        provider::get_users_in_context($userlist);
        $this->assertEquals([$user->id], $userlist->get_userids());
    }

    /**
     * The sources, indexes and selections modified by a user are exported.
     */
    public function test_export_user_data(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $otheruser = $this->getDataGenerator()->create_user();
        $data = $this->create_user_data($user, $otheruser);

        $this->export_context_data_for_user($user->id, $data['coursecontext'], 'local_ai_content');

        $exported = writer::with_context($data['coursecontext'])->get_data([get_string('pluginname', 'local_ai_content')]);
        $this->assertSame('Document', $exported->sources[0]['name']);
        $this->assertSame($data['index']->get_embeddingmodel(), $exported->indexes[0]['embeddingmodel']);
        $this->assertSame('Document', $exported->indexes[0]['source']);
        $this->assertSame(source_selection_store::MODE_FULL, $exported->selections[0]['mode']);
        $this->assertSame('Document', $exported->selections[0]['source']);
        $this->assertFalse(writer::with_context($data['othercontext'])->has_any_data());
    }

    /**
     * Deleting the data of a user anonymises the sources, indexes and selections modified by the user, they are kept as
     * they belong to the context.
     */
    public function test_delete_data_for_user_anonymises(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $otheruser = $this->getDataGenerator()->create_user();
        $data = $this->create_user_data($user, $otheruser);

        provider::delete_data_for_user(new approved_contextlist(
            $user,
            'local_ai_content',
            [$data['coursecontext']->id, $data['othercontext']->id]
        ));

        $this->assert_usermodified($data['coursecontext'], 0);
        $this->assert_usermodified($data['othercontext'], (int) $otheruser->id);
    }

    /**
     * Deleting the data of users in a context anonymises only their data in the context.
     */
    public function test_delete_data_for_users_anonymises(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $otheruser = $this->getDataGenerator()->create_user();
        $data = $this->create_user_data($user, $otheruser);

        provider::delete_data_for_users(new approved_userlist($data['othercontext'], 'local_ai_content', [$user->id]));
        $this->assert_usermodified($data['othercontext'], (int) $otheruser->id);

        provider::delete_data_for_users(new approved_userlist(
            $data['othercontext'],
            'local_ai_content',
            [$user->id, $otheruser->id]
        ));
        $this->assert_usermodified($data['othercontext'], 0);
        $this->assert_usermodified($data['coursecontext'], (int) $user->id);
    }

    /**
     * Deleting the data of all users in a context anonymises all data of the context.
     */
    public function test_delete_data_for_all_users_in_context_anonymises(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        $otheruser = $this->getDataGenerator()->create_user();
        $data = $this->create_user_data($user, $otheruser);

        provider::delete_data_for_all_users_in_context($data['coursecontext']);

        $this->assert_usermodified($data['coursecontext'], 0);
        $this->assert_usermodified($data['othercontext'], (int) $otheruser->id);
    }
}
