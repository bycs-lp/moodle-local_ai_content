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

use core\exception\access_denied_exception;

/**
 * Tests for access_guard.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(access_guard::class)]
final class access_guard_test extends \advanced_testcase {
    /**
     * Data provider for test_manage_access_requires_course_access.
     *
     * @return array Datasets with whether the user is enrolled and whether access is expected.
     */
    public static function manage_access_requires_course_access_provider(): array {
        return [
            'enrolled' => ['enrolled' => true, 'expected' => true],
            'category_role_only' => ['enrolled' => false, 'expected' => false],
        ];
    }

    /**
     * Managing the sources of a course requires access to the course, holding local/ai_content:managesources through a
     * role in the course category is not enough.
     *
     * @param bool $enrolled Whether the user is enrolled in the course.
     * @param bool $expected Whether the user is expected to get access.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('manage_access_requires_course_access_provider')]
    public function test_manage_access_requires_course_access(bool $enrolled, bool $expected): void {
        $this->resetAfterTest();
        $category = $this->getDataGenerator()->create_category();
        $course = $this->getDataGenerator()->create_course(['category' => $category->id]);
        $user = $this->getDataGenerator()->create_user();
        $roleid = $this->getDataGenerator()->create_role();
        assign_capability('local/ai_content:managesources', CAP_ALLOW, $roleid, \context_system::instance()->id);
        $this->getDataGenerator()->role_assign($roleid, $user->id, \context_coursecat::instance($category->id)->id);
        if ($enrolled) {
            $this->getDataGenerator()->enrol_user($user->id, $course->id, 'student');
        }
        $coursecontext = \context_course::instance($course->id);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $document = $generator->create_source(['contextid' => $coursecontext->id]);
        $this->setUser($user);
        $accessguard = \core\di::get(access_guard::class);

        $checks = [
            'require_manage_access' => fn() => $accessguard->require_manage_access($coursecontext),
            'require_manage_access_for_source' => fn() => $accessguard->require_manage_access_for_source($document),
        ];
        foreach ($checks as $name => $check) {
            try {
                $check();
                $this->assertTrue($expected, $name . ' must deny access');
            } catch (access_denied_exception $exception) {
                $this->assertFalse($expected, $name . ' must grant access');
            }
        }
    }
}

