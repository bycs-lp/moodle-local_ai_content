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

use local_ai_manager\base_purpose;
use local_ai_manager\request_options;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Tests for the hook callbacks of local_ai_content.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(hook_callbacks::class)]
final class hook_callbacks_test extends \advanced_testcase {
    /**
     * Data provider for test_additional_request_options.
     *
     * @return array Datasets with the submitted options, the expected request options or null if they are invalid.
     */
    public static function additional_request_options_provider(): array {
        return [
            'sourceids_are_sanitized' => [
                'options' => [rag_manager::OPTION_SOURCEIDS => '1, 2,<b>3</b>'],
                'expected' => [rag_manager::OPTION_SOURCEIDS => '1,2,3'],
            ],
            'positive_maxretrievedchars' => [
                'options' => [rag_manager::OPTION_MAXRETRIEVEDCHARS => 50000],
                'expected' => [rag_manager::OPTION_MAXRETRIEVEDCHARS => 50000],
            ],
            'zero_maxretrievedchars' => [
                'options' => [rag_manager::OPTION_MAXRETRIEVEDCHARS => 0],
                'expected' => null,
            ],
            'negative_maxretrievedchars' => [
                'options' => [rag_manager::OPTION_MAXRETRIEVEDCHARS => -10],
                'expected' => null,
            ],
        ];
    }

    /**
     * Test that the RAG request options are registered for the AI requests and validated.
     *
     * @param array $options The submitted options.
     * @param array|null $expected The expected request options, null if the options are invalid.
     */
    #[DataProvider('additional_request_options_provider')]
    public function test_additional_request_options(array $options, ?array $expected): void {
        global $CFG;
        \core\di::set(
            \core\hook\manager::class,
            \core\hook\manager::phpunit_get_instance([
                'local_ai_content' => $CFG->dirroot . '/local/ai_content/db/hooks.php',
            ]),
        );
        if ($expected === null) {
            $this->expectException(\coding_exception::class);
        }

        $requestoptions = new request_options(new base_purpose(), \core\context\system::instance(), 'block_ai_chat', $options);

        $this->assertSame($expected, $requestoptions->get_options());
    }
}
