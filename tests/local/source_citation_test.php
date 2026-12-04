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
 * Tests for source_citation.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_citation::class)]
final class source_citation_test extends \basic_testcase {
    /**
     * Data provider for test_url_is_cleaned.
     *
     * @return array Datasets with the URL and the expected stored URL.
     */
    public static function url_is_cleaned_provider(): array {
        return [
            'https' => ['url' => 'https://example.com/doc?id=1#page=4', 'expected' => 'https://example.com/doc?id=1#page=4'],
            'relative' => ['url' => '/mod/page/view.php?id=4', 'expected' => '/mod/page/view.php?id=4'],
            'javascript' => ['url' => 'javascript:alert(1)', 'expected' => ''],
            'data' => ['url' => 'data:text/html,<script>alert(1)</script>', 'expected' => ''],
        ];
    }

    /**
     * URLs are linked in the UI, so only valid URLs are kept, also when reading a citation from JSON (e.g. of a backup).
     *
     * @param string $url The URL of the citation.
     * @param string $expected The expected URL of the citation.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('url_is_cleaned_provider')]
    public function test_url_is_cleaned(string $url, string $expected): void {
        $this->assertSame($expected, source_citation::create('Title', $url)->get_url());
        $this->assertSame($expected, source_citation::from_json(json_encode(['title' => 'Title', 'url' => $url]))->get_url());

        $citation = source_citation::create('Title');
        $citation->set_url($url);
        $this->assertSame($expected, $citation->get_url());
    }
}

