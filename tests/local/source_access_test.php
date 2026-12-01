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
    public function test_filter_accessible_sources(): void {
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

        $accessible = \core\di::get(source_access::class)->filter_accessible_sources($sources, (int) $user->id);

        $this->assertSame(['visiblemodule', 'coursedocument', 'globaldocument'], array_keys($accessible));
        $this->assertTrue(\core\di::get(source_access::class)->can_access_source($sources['visiblemodule'], (int) $user->id));
        $this->assertFalse(\core\di::get(source_access::class)->can_access_source($sources['hiddenmodule'], (int) $user->id));
    }
}

