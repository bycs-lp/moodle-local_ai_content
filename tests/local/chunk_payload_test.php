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

use local_ai_manager\local\vector_record;

/**
 * Tests for chunk_payload.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(chunk_payload::class)]
final class chunk_payload_test extends \basic_testcase {
    /**
     * Tests that the stored metadata keeps the payload format and omits empty optional values.
     */
    public function test_to_metadata(): void {
        $this->assertSame(['chunk' => 2, 'maxchunks' => 5], (new chunk_payload(2, 5))->to_metadata());
        $this->assertSame(
            ['chunk' => 2, 'maxchunks' => 5, 'locator' => '12', 'url' => 'https://example.com/doc#page=12'],
            (new chunk_payload(2, 5, '12', 'https://example.com/doc#page=12'))->to_metadata()
        );
    }

    /**
     * Tests that a payload written by the indexer is read back unchanged.
     */
    public function test_from_record_round_trip(): void {
        $payload = new chunk_payload(3, 7, '4', 'https://example.com/doc#page=4');

        $read = chunk_payload::from_record(new vector_record('', 'Content', 1, $payload->to_metadata()));

        $this->assertSame(3, $read->get_chunk());
        $this->assertSame(7, $read->get_maxchunks());
        $this->assertSame('4', $read->get_locator());
        $this->assertSame('https://example.com/doc#page=4', $read->get_url());
    }

    /**
     * Tests reading the payload of an external vector which lacks the values or stores them with other types.
     */
    public function test_from_record_external_vector(): void {
        $empty = chunk_payload::from_record(new vector_record('', 'Content', 0));
        $this->assertSame(0, $empty->get_chunk());
        $this->assertSame(0, $empty->get_maxchunks());
        $this->assertSame('', $empty->get_locator());
        $this->assertSame('', $empty->get_url());

        $typed = chunk_payload::from_record(new vector_record('', 'Content', 0, ['chunk' => '2', 'locator' => 12]));
        $this->assertSame(2, $typed->get_chunk());
        $this->assertSame('12', $typed->get_locator());

        $script = chunk_payload::from_record(new vector_record('', 'Content', 0, ['url' => 'javascript:alert(1)']));
        $this->assertSame('', $script->get_url());
    }

    /**
     * Tests the filter for reading chunks of a document.
     */
    public function test_chunk_filter(): void {
        $this->assertSame(['chunk' => [1, 2, 3]], chunk_payload::chunk_filter([1, 2, 3]));
    }
}
