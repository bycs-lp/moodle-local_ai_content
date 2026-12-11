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
 * Tests for source_access.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_access::class)]
final class source_access_test extends \advanced_testcase {
    /**
     * Sources of all types are checked together: visible activities and documents of courses the user is enrolled in and
     * global documents are accessible, hidden activities, missing course modules and documents of other courses are not.
     */
    public function test_filter_usable_checks_access(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course();
        $user = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $visiblepage = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $hiddenpage = $this->getDataGenerator()->create_module('page', ['course' => $course->id, 'visible' => 0]);
        $coursecontextid = \context_course::instance($course->id)->id;
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $modulesource = static fn(int $cmid): source => $generator->create_source([
            'contextid' => $coursecontextid,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $cmid,
        ]);
        $sources = [
            'visiblemodule' => $modulesource($visiblepage->cmid),
            'hiddenmodule' => $modulesource($hiddenpage->cmid),
            'missingmodule' => $modulesource($hiddenpage->cmid + 1000),
            'coursedocument' => $generator->create_source(['contextid' => $coursecontextid]),
            'othercoursedocument' => $generator->create_source(['contextid' => \context_course::instance($othercourse->id)->id]),
            'globaldocument' => $generator->create_source(['contextid' => \context_system::instance()->id]),
        ];

        $usable = \core\di::get(source_access::class)->filter_usable($sources, (int) $user->id);

        $this->assertSame([
            $sources['visiblemodule']->get_id(),
            $sources['coursedocument']->get_id(),
            $sources['globaldocument']->get_id(),
        ], array_keys($usable));
    }

    /**
     * Visible activities are only accessible in courses the user can access, although every authenticated user holds the
     * view capability of modules like mod_page.
     */
    public function test_filter_usable_requires_course_access_for_modules(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course();
        $hiddencourse = $this->getDataGenerator()->create_course(['visible' => 0]);
        $user = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $this->getDataGenerator()->enrol_user($user->id, $hiddencourse->id, 'student');
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $modulesource = function (\stdClass $course) use ($generator): source {
            $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
            return $generator->create_source([
                'contextid' => \context_course::instance($course->id)->id,
                'sourcetype' => source::TYPE_MODULE,
                'cmid' => $page->cmid,
            ]);
        };
        $sources = [
            'enrolledcourse' => $modulesource($course),
            'othercourse' => $modulesource($othercourse),
            'hiddencourse' => $modulesource($hiddencourse),
        ];

        $usable = \core\di::get(source_access::class)->filter_usable($sources, (int) $user->id);

        $this->assertSame([$sources['enrolledcourse']->get_id()], array_keys($usable));
    }

    /**
     * Documents of a course are only accessible if the user can access the course, holding local/ai_content:usesource
     * through a role in the course category or being enrolled in a hidden course is not enough.
     */
    public function test_filter_usable_requires_course_access_for_documents(): void {
        $this->resetAfterTest();
        $category = $this->getDataGenerator()->create_category();
        $course = $this->getDataGenerator()->create_course(['category' => $category->id]);
        $othercourse = $this->getDataGenerator()->create_course(['category' => $category->id]);
        $hiddencourse = $this->getDataGenerator()->create_course(['category' => $category->id, 'visible' => 0]);
        $user = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $this->getDataGenerator()->enrol_user($user->id, $hiddencourse->id, 'student');
        $roleid = $this->getDataGenerator()->create_role();
        assign_capability('local/ai_content:usesource', CAP_ALLOW, $roleid, \context_system::instance()->id);
        $this->getDataGenerator()->role_assign($roleid, $user->id, \context_coursecat::instance($category->id)->id);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $document = static fn(\stdClass $course): source => $generator->create_source([
            'contextid' => \context_course::instance($course->id)->id,
        ]);
        $sources = [
            'enrolledcourse' => $document($course),
            'othercourse' => $document($othercourse),
            'hiddencourse' => $document($hiddencourse),
        ];

        $usable = \core\di::get(source_access::class)->filter_usable($sources, (int) $user->id);

        $this->assertSame([$sources['enrolledcourse']->get_id()], array_keys($usable));
    }

    /**
     * The selection modes of several sources are determined together, each source gets its own modes. Sources which cannot
     * be selected or not with their requested mode are dropped.
     */
    public function test_filter_usable_returns_selectable_modes(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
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
        $sources = [$indexed, $failed, $disabled, $external];
        $full = source_selection_store::MODE_FULL;
        $search = source_selection_store::MODE_SEARCH;
        $access = \core\di::get(source_access::class);

        $this->assertSame([
            $indexed->get_id() => [$full, $search],
            $failed->get_id() => [$full],
            $external->get_id() => [$search],
        ], $access->filter_usable($sources));

        $requestedmodes = [
            $indexed->get_id() => $search,
            $failed->get_id() => $search,
            $disabled->get_id() => $full,
            $external->get_id() => $full,
        ];
        $this->assertSame([$indexed->get_id() => [$full, $search]], $access->filter_usable($sources, null, $requestedmodes));
    }
}
