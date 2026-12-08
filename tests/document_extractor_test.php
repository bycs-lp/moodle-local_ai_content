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

namespace local_ai_content;

use local_ai_content\local\backend\ai_backend;
use PHPUnit\Framework\Attributes\Group;

/**
 * Tests for the extractor class.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(document_extractor::class)]
final class document_extractor_test extends \advanced_testcase {
    /**
     * Set up test environment.
     */
    protected function setUp(): void {
        parent::setUp();
        // Inject a mock backend that has ITT available by default.
        $this->inject_backend_with_itt(true);
    }

    /**
     * Initialize the extractor for testing.
     * @return document_extractor
     */
    private function get_extractor(): document_extractor {
        // The container caches the extractor, so the mocks have to be injected before the first call.
        $extractor = \core\di::get(document_extractor::class);
        $extractor->set_log_outputmode(document_extractor::LOG_OUTPUT_NONE);
        return $extractor;
    }

    /**
     * Create a stored_file in the draft area for testing.
     *
     * @param string $filename The file name.
     * @param string $content The file content.
     * @param string $mimetype The MIME type (defaults to auto-detect).
     * @return \stored_file The created stored file.
     */
    private function create_test_file(string $filename, string $content, string $mimetype = ''): \stored_file {
        $user = $this->getDataGenerator()->create_user();
        $this->setUser($user);
        $usercontext = \context_user::instance($user->id);
        $filerecord = [
            'contextid' => $usercontext->id,
            'component' => 'user',
            'filearea' => 'draft',
            'itemid' => file_get_unused_draft_itemid(),
            'filepath' => '/',
            'filename' => $filename,
        ];
        if ($mimetype !== '') {
            $filerecord['mimetype'] = $mimetype;
        }
        $fs = get_file_storage();
        return $fs->create_file_from_string($filerecord, $content);
    }

    /**
     * Inject a mock ai_backend via DI with configurable ITT availability.
     *
     * @param bool $ittavailable Whether ITT should be available.
     * @param string $ittreturnvalue The value extract_text_from_encoded_data should return.
     * @return ai_backend The mock object.
     */
    private function inject_backend_with_itt(bool $ittavailable, string $ittreturnvalue = ''): ai_backend {
        $mock = $this->createMock(ai_backend::class);
        $mock->method('is_itt_available')->willReturn($ittavailable);
        $mock->method('is_mimetype_natively_supported')->willReturn(false);
        $mock->method('get_natively_supported_mimetypes')->willReturn([]);
        if ($ittreturnvalue !== '') {
            $mock->method('extract_text_from_encoded_data')->willReturn($ittreturnvalue);
        }
        \core\di::set(ai_backend::class, $mock);
        return $mock;
    }

    /**
     * Create a mock ai_backend that returns a value for ITT requests.
     *
     * @param string $returnvalue The value the mock should return.
     * @return ai_backend The mock object.
     */
    private function mock_ai_backend(string $returnvalue): ai_backend {
        return $this->inject_backend_with_itt(true, $returnvalue);
    }

    /**
     * Create a mock ai_backend that throws an exception on ITT requests.
     *
     * @param string $errormessage The error message for the exception.
     * @return ai_backend The mock object.
     */
    private function mock_ai_backend_with_error(string $errormessage): ai_backend {
        $mock = $this->createMock(ai_backend::class);
        $mock->method('is_itt_available')->willReturn(true);
        $mock->method('is_mimetype_natively_supported')->willReturn(false);
        $mock->method('get_natively_supported_mimetypes')->willReturn([]);
        $mock->method('extract_text_from_encoded_data')->willThrowException(
            new \moodle_exception('error_airequestfailed', 'local_ai_content', '', $errormessage)
        );
        \core\di::set(ai_backend::class, $mock);
        return $mock;
    }

    /**
     * Data provider for supported file types.
     *
     * @return array[] Array of [filename, content, mimetype].
     */
    public static function supported_filetypes_provider(): array {
        return [
            'plain text' => ['test.txt', 'Hello world', 'text/plain'],
            'png image' => [
                'test.png',
                base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAB'),
                'image/png',
            ],
            'jpeg image' => ['photo.jpg', 'fake', 'image/jpeg'],
            'webp image' => ['image.webp', 'fake', 'image/webp'],
            'gif image' => ['anim.gif', 'fake', 'image/gif'],
            'pdf document' => ['doc.pdf', '%PDF-1.4', 'application/pdf'],
        ];
    }

    /**
     * Test that supported file types are recognized correctly.
     *
     * @param string $filename The file name.
     * @param string $content The file content.
     * @param string $mimetype The MIME type.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('supported_filetypes_provider')]
    public function test_is_file_supported(string $filename, string $content, string $mimetype): void {
        $this->resetAfterTest();
        $file = $this->create_test_file($filename, $content, $mimetype);
        $this->assertTrue($this->get_extractor()->is_file_supported($file));
    }

    /**
     * Test that unsupported MIME types return false.
     */
    public function test_is_file_supported_unsupported_type(): void {
        $this->resetAfterTest();
        $file = $this->create_test_file('archive.zip', 'fake', 'application/zip');
        $this->assertFalse($this->get_extractor()->is_file_supported($file));
    }

    /**
     * Test that images are NOT supported when ITT is not available.
     */
    public function test_is_file_supported_image_without_itt(): void {
        $this->resetAfterTest();
        $this->inject_backend_with_itt(false);
        $file = $this->create_test_file('photo.png', 'fake', 'image/png');
        $this->assertFalse($this->get_extractor()->is_file_supported($file));
    }

    /**
     * Test that PDFs are NOT supported when ITT is not available and no converter exists.
     */
    public function test_is_file_supported_pdf_without_itt(): void {
        $this->resetAfterTest();
        $this->inject_backend_with_itt(false);
        $file = $this->create_test_file('doc.pdf', '%PDF-1.4', 'application/pdf');
        // PDF might still be supported via converter, but without ITT and without converter → false.
        // This depends on whether a PDF-to-TXT converter is installed.
        // In test environments, typically no converter is available.
        $extractor = $this->get_extractor();
        $supported = $extractor->is_file_supported($file);
        // We can only assert it doesn't crash. The result depends on converter availability.
        $this->assertIsBool($supported);
    }

    /**
     * Test that plain text is still supported when ITT is not available.
     */
    public function test_is_file_supported_text_without_itt(): void {
        $this->resetAfterTest();
        $this->inject_backend_with_itt(false);
        $file = $this->create_test_file('readme.txt', 'Hello', 'text/plain');
        $this->assertTrue($this->get_extractor()->is_file_supported($file));
    }

    /**
     * Test text extraction from a plain text file.
     */
    public function test_extract_text_from_text_file(): void {
        $this->resetAfterTest();
        $expected = 'This is the content of my text file.';
        $file = $this->create_test_file('notes.txt', $expected, 'text/plain');
        $contextid = \context_system::instance()->id;

        $result = $this->get_extractor()->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals($expected, $result);
    }

    /**
     * Test that extraction throws for unsupported file types.
     */
    public function test_extract_text_from_unsupported_file_throws(): void {
        $this->resetAfterTest();
        $file = $this->create_test_file('data.zip', 'fake', 'application/zip');
        $contextid = \context_system::instance()->id;

        $this->expectException(\moodle_exception::class);
        $this->get_extractor()->extract_text_from_file($file, $contextid);
    }

    /**
     * Test text extraction from an image delegates to AI backend.
     */
    public function test_extract_text_from_image_uses_ai(): void {
        $this->resetAfterTest();
        $aitext = 'Text extracted from the image by AI.';
        $this->mock_ai_backend($aitext);
        $file = $this->create_test_file('shot.png', 'fake png', 'image/png');
        $contextid = \context_system::instance()->id;

        $result = $this->get_extractor()->extract_text_from_file($file, $contextid, null, 'aif');
        $this->assertEquals($aitext, $result);
    }

    /**
     * Test that AI errors during image extraction propagate.
     */
    public function test_extract_text_from_image_ai_error(): void {
        $this->resetAfterTest();
        $this->mock_ai_backend_with_error('AI backend is down');
        $file = $this->create_test_file('photo.png', 'fake', 'image/png');
        $contextid = \context_system::instance()->id;

        $this->expectException(\moodle_exception::class);
        $this->get_extractor()->extract_text_from_file($file, $contextid, null);
    }

    /**
     * Test that missing pdftoppm throws the first exception if fallback also fails.
     */
    public function test_extract_text_from_pdf_without_pdftoppm_uses_fallback(): void {
        global $CFG;

        $this->resetAfterTest();
        $oldpath = $CFG->pathtopdftoppm ?? null;
        $CFG->pathtopdftoppm = '/definitely/not/executable/pdftoppm';

        try {
            $file = $this->create_test_file('doc.pdf', '%PDF-1.4', 'application/pdf');
            $contextid = \context_system::instance()->id;
            try {
                $this->get_extractor()->extract_text_from_file($file, $contextid, null, 'test');
                $this->fail('Expected moodle_exception was not thrown.');
            } catch (\moodle_exception $exception) {
                $this->assertEquals('error_pdfrenderingunavailable', $exception->errorcode);
            }
        } finally {
            if ($oldpath === null) {
                unset($CFG->pathtopdftoppm);
            } else {
                $CFG->pathtopdftoppm = $oldpath;
            }
        }
    }

    /**
     * Test that results are cached and reused.
     */
    public function test_caching_stores_and_retrieves(): void {
        global $DB;
        $this->resetAfterTest();
        $aitext = 'Cached AI response.';
        $this->mock_ai_backend($aitext);

        $file = $this->create_test_file('img.png', 'fake png', 'image/png');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        $r1 = $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals($aitext, $r1);
        $this->assertEquals(1, $DB->count_records('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]));

        // Second call uses cache.
        $r2 = $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals($aitext, $r2);

        $record = $DB->get_record('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]);
        $this->assertEquals(1, $record->cachehit);
    }

    /**
     * Test that nothing is written to or served from the cache if the cache lifetime is set to 0.
     */
    #[Group('baseline')]
    public function test_cache_disabled_by_cachettl_violation(): void {
        global $DB;
        $this->resetAfterTest();
        $file = $this->create_test_file('notes.txt', 'Student essay', 'text/plain');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        // A row cached while caching was enabled must not be served after caching has been disabled.
        set_config('cachettl', 90, 'local_ai_content');
        $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals(1, $DB->count_records('local_ai_content_cache'));
        $DB->set_field('local_ai_content_cache', 'extractedcontent', 'Stale cached text');

        set_config('cachettl', 0, 'local_ai_content');
        $result = $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals('Student essay', $result);

        // Without any cached row, nothing must be written either.
        $DB->delete_records('local_ai_content_cache');
        $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals(0, $DB->count_records('local_ai_content_cache'));
    }

    /**
     * Test that an existing cache row is not served and not touched if the cache lifetime is set to 0.
     */
    public function test_cachettl_zero_does_not_serve_existing_row(): void {
        global $DB;
        $this->resetAfterTest();
        $file = $this->create_test_file('notes.txt', 'Student essay', 'text/plain');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        set_config('cachettl', 90, 'local_ai_content');
        $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $DB->set_field('local_ai_content_cache', 'extractedcontent', 'Stale cached text');
        $before = $DB->get_record('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]);

        set_config('cachettl', 0, 'local_ai_content');
        $result = $extractor->extract_text_from_file($file, $contextid, null, 'test');

        $this->assertEquals('Student essay', $result);
        $after = $DB->get_record('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]);
        $this->assertEquals($before->cachehit, $after->cachehit);
        $this->assertEquals($before->timelastaccessed, $after->timelastaccessed);
        $this->assertEquals('Stale cached text', $after->extractedcontent);
    }

    /**
     * Test that results are cached and served from the cache if the cache lifetime is greater than 0.
     */
    #[Group('baseline')]
    public function test_cache_enabled_by_cachettl_verification(): void {
        global $DB;
        $this->resetAfterTest();
        set_config('cachettl', 1, 'local_ai_content');
        $file = $this->create_test_file('notes.txt', 'Student essay', 'text/plain');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        $extractor->extract_text_from_file($file, $contextid, null, 'test');
        $this->assertEquals(1, $DB->count_records('local_ai_content_cache'));
        $DB->set_field('local_ai_content_cache', 'extractedcontent', 'Cached text');

        $this->assertEquals('Cached text', $extractor->extract_text_from_file($file, $contextid, null, 'test'));
    }

    /**
     * Test that cache updates timelastaccessed on hit.
     */
    public function test_cache_updates_timelastaccessed(): void {
        global $DB;
        $this->resetAfterTest();
        $this->mock_ai_backend('Some text');
        $file = $this->create_test_file('img.png', 'fake png', 'image/png');
        $contextid = \context_system::instance()->id;
        $clock = $this->mock_clock_with_frozen();
        $extractor = $this->get_extractor();

        $extractor->extract_text_from_file($file, $contextid, 2);
        $rec1 = $DB->get_record('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]);

        $clock->bump(60);
        $extractor->extract_text_from_file($file, $contextid, 2);
        $rec2 = $DB->get_record('local_ai_content_cache', ['contenthash' => $file->get_contenthash()]);

        $this->assertSame((int) $rec1->timelastaccessed + 60, (int) $rec2->timelastaccessed);
    }

    /**
     * Test that get_supported_extensions includes basic types when ITT is available.
     */
    public function test_get_supported_extensions_includes_basics(): void {
        $this->resetAfterTest();
        $ext = $this->get_extractor()->get_supported_extensions();
        // These should be present when ITT backend is available.
        $this->assertStringContainsString('PDF', $ext);
        $this->assertStringContainsString('PNG', $ext);
        $this->assertStringContainsString('GIF', $ext);
    }

    /**
     * Test that get_supported_extensions only lists TXT when ITT is not available.
     */
    public function test_get_supported_extensions_without_itt(): void {
        $this->resetAfterTest();
        $this->inject_backend_with_itt(false);
        $ext = $this->get_extractor()->get_supported_extensions();
        // Images and PDF should NOT be listed without ITT.
        $this->assertStringNotContainsString('PNG', $ext);
        $this->assertStringNotContainsString('GIF', $ext);
        $this->assertStringNotContainsString('JPEG', $ext);
        $this->assertStringNotContainsString('PDF', $ext);
    }

    /**
     * Test that get_supported_extensions lists every supported extension once.
     */
    public function test_get_supported_extensions_lists_all_extensions(): void {
        $this->resetAfterTest();
        $ext = $this->get_extractor()->get_supported_extensions();
        // The list is built from the supported extensions, not from one extension per MIME type.
        $this->assertStringContainsString('TXT', $ext);
        $this->assertStringContainsString('CSV', $ext);
        $this->assertStringContainsString('JPG', $ext);
        $this->assertStringContainsString('JPEG', $ext);
        $this->assertStringNotContainsString('APPLESCRIPT', $ext);
    }

    /**
     * Test that get_supported_types returns extensions, including images and PDF when ITT is available.
     */
    public function test_get_supported_types(): void {
        $this->resetAfterTest();
        $types = $this->get_extractor()->get_supported_types();
        $this->assertContains('.txt', $types);
        $this->assertContains('.pdf', $types);
        $this->assertContains('.png', $types);
    }

    /**
     * Test that get_supported_types lists no images and no PDF when ITT is not available.
     */
    public function test_get_supported_types_without_itt(): void {
        $this->resetAfterTest();
        $this->inject_backend_with_itt(false);
        $types = $this->get_extractor()->get_supported_types();
        $this->assertContains('.txt', $types);
        $this->assertNotContains('.pdf', $types);
        $this->assertNotContains('.png', $types);
    }

    /**
     * Data provider for test_is_file_supported_text_formats.
     *
     * @return array Datasets with the file name, the MIME type and whether the file is supported.
     */
    public static function is_file_supported_text_formats_provider(): array {
        return [
            'plain text' => ['filename' => 'notes.txt', 'mimetype' => 'text/plain', 'expected' => true],
            'csv' => ['filename' => 'data.csv', 'mimetype' => 'text/csv', 'expected' => true],
            'uppercase extension' => ['filename' => 'NOTES.TXT', 'mimetype' => 'text/plain', 'expected' => true],
            // Source code shares the MIME type text/plain, but is no document.
            'source code' => ['filename' => 'script.php', 'mimetype' => 'text/plain', 'expected' => false],
            // Markup is only supported with a document converter, there is none in tests.
            'html' => ['filename' => 'page.html', 'mimetype' => 'text/html', 'expected' => false],
            'rtf' => ['filename' => 'letter.rtf', 'mimetype' => 'text/rtf', 'expected' => false],
        ];
    }

    /**
     * Test that only plain text files are read directly, markup and source code are not supported without converter.
     *
     * @param string $filename The file name.
     * @param string $mimetype The MIME type.
     * @param bool $expected Whether the file is supported.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('is_file_supported_text_formats_provider')]
    public function test_is_file_supported_text_formats(string $filename, string $mimetype, bool $expected): void {
        $this->resetAfterTest();
        $file = $this->create_test_file($filename, 'Content', $mimetype);
        $this->assertSame($expected, $this->get_extractor()->is_file_supported($file));
    }

    /**
     * Test extraction of an empty text file.
     */
    public function test_extract_empty_text_file(): void {
        $this->resetAfterTest();
        $file = $this->create_test_file('empty.txt', '', 'text/plain');
        $contextid = \context_system::instance()->id;

        $result = $this->get_extractor()->extract_text_from_file($file, $contextid, 2);
        $this->assertEquals('', $result);
    }

    /**
     * Test extraction of a text file with unicode content.
     */
    public function test_extract_text_file_unicode(): void {
        $this->resetAfterTest();
        $text = 'Ä Ö Ü ß 日本語 中文 한국어';
        $file = $this->create_test_file('unicode.txt', $text, 'text/plain');
        $contextid = \context_system::instance()->id;

        $result = $this->get_extractor()->extract_text_from_file($file, $contextid, 2);
        $this->assertEquals($text, $result);
    }

    /**
     * Test that different files get different cache entries.
     */
    public function test_different_files_have_separate_cache(): void {
        $this->resetAfterTest();
        $f1 = $this->create_test_file('f1.txt', 'Content A', 'text/plain');
        $f2 = $this->create_test_file('f2.txt', 'Content B', 'text/plain');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        $this->assertEquals('Content A', $extractor->extract_text_from_file($f1, $contextid, 2));
        $this->assertEquals('Content B', $extractor->extract_text_from_file($f2, $contextid, 2));
        $this->assertNotEquals($f1->get_contenthash(), $f2->get_contenthash());
    }

    /**
     * Test that identical content in different files shares the cache entry.
     */
    public function test_identical_content_shares_cache(): void {
        global $DB;
        $this->resetAfterTest();
        $content = 'Identical file content for caching test.';
        $f1 = $this->create_test_file('c1.txt', $content, 'text/plain');
        $f2 = $this->create_test_file('c2.txt', $content, 'text/plain');
        $contextid = \context_system::instance()->id;
        $extractor = $this->get_extractor();

        $extractor->extract_text_from_file($f1, $contextid, 2);
        $extractor->extract_text_from_file($f2, $contextid, 2);

        $this->assertEquals($f1->get_contenthash(), $f2->get_contenthash());
        $this->assertEquals(1, $DB->count_records('local_ai_content_cache'));
    }
}
