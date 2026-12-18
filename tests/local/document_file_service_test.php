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

use local_ai_content\document_extractor;
use local_ai_content\exception\validation_failed_exception;

/**
 * Tests for the service managing the files of document sources.
 *
 * Plain text files are extracted without AI, so the real extractor is used unless the file type has to be unsupported.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(document_file_service::class)]
final class document_file_service_test extends \advanced_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \core\context\course The course context. */
    private \core\context\course $coursecontext;

    /** @var \stdClass Editing teacher of the course. */
    private \stdClass $teacher;

    /** @var \local_ai_content_generator The generator of the plugin. */
    private \local_ai_content_generator $generator;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->course = $this->getDataGenerator()->create_course();
        $this->coursecontext = \core\context\course::instance($this->course->id);
        $this->teacher = $this->getDataGenerator()->create_and_enrol($this->course, 'editingteacher');
        $this->generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
    }

    /**
     * A draft area with one supported file is accepted.
     */
    public function test_get_valid_draft_file(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $draftitemid = $this->generator->create_draft_file('notes.txt', 'Hello');

        $file = \core\di::get(document_file_service::class)->get_valid_draft_file($this->coursecontext, $draftitemid);

        $this->assertSame('notes.txt', $file->get_filename());
    }

    /**
     * An empty draft area is reported as missing file.
     */
    public function test_get_valid_draft_file_without_file(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);

        $this->expectExceptionObject(
            new validation_failed_exception('draftItemId', validation_failed_exception::CODE_REQUIRED)
        );
        \core\di::get(document_file_service::class)->get_valid_draft_file($this->coursecontext, file_get_unused_draft_itemid());
    }

    /**
     * A file larger than the admin setting documentmaxbytes is rejected.
     */
    public function test_get_valid_draft_file_too_large(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        set_config('documentmaxbytes', 3, 'local_ai_content');
        $draftitemid = $this->generator->create_draft_file('notes.txt', 'Hello');

        try {
            \core\di::get(document_file_service::class)->get_valid_draft_file($this->coursecontext, $draftitemid);
            $this->fail('A too large file must be rejected.');
        } catch (validation_failed_exception $e) {
            $this->assertSame(validation_failed_exception::CODE_INVALID, $e->failurecode);
        }
    }

    /**
     * A file whose text cannot be extracted is rejected.
     */
    public function test_get_valid_draft_file_unsupported(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $extractor = $this->createMock(document_extractor::class);
        $extractor->method('is_file_supported')->willReturn(false);
        \core\di::set(document_extractor::class, $extractor);
        $draftitemid = $this->generator->create_draft_file('notes.txt', 'Hello');

        try {
            \core\di::get(document_file_service::class)->get_valid_draft_file($this->coursecontext, $draftitemid);
            $this->fail('An unsupported file must be rejected.');
        } catch (validation_failed_exception $e) {
            $this->assertSame(validation_failed_exception::CODE_INVALID, $e->failurecode);
        }
    }

    /**
     * Saving a file resets the content, which is extracted from the file afterwards.
     */
    public function test_save_draft_file_and_extract_text(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        \core\di::get(document_extractor::class)->set_log_outputmode(document_extractor::LOG_OUTPUT_NONE);
        $service = \core\di::get(document_file_service::class);
        $document = $this->generator->create_source(['contextid' => $this->coursecontext->id, 'content' => 'Old content']);
        $this->assertFalse($service->has_pending_extraction($document));

        $service->save_draft_file($document, $this->generator->create_draft_file('notes.txt', 'Text of the file'));

        $reloaded = source::get_record(['id' => $document->get_id()]);
        $this->assertSame('', $reloaded->get_content());
        $this->assertSame('notes.txt', $service->get_file($reloaded)->get_filename());
        $this->assertTrue($service->has_pending_extraction($reloaded));

        $service->extract_text($reloaded);

        $reloaded = source::get_record(['id' => $document->get_id()]);
        $this->assertSame('Text of the file', $reloaded->get_content());
        $this->assertFalse($service->has_pending_extraction($reloaded));
    }

    /**
     * The files of several documents are read at once, documents without file and other sources have none.
     */
    public function test_get_files(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $service = \core\di::get(document_file_service::class);
        $withfile = $this->generator->create_source(['contextid' => $this->coursecontext->id]);
        $withoutfile = $this->generator->create_source(['contextid' => $this->coursecontext->id]);
        $service->save_draft_file($withfile, $this->generator->create_draft_file('notes.txt', 'Text'));

        $files = $service->get_files([$withfile, $withoutfile]);

        $this->assertSame([$withfile->get_id()], array_keys($files));
        $this->assertStringContainsString(
            "/{$this->coursecontext->id}/local_ai_content/document/{$withfile->get_id()}/notes.txt",
            $service->get_file_url($files[$withfile->get_id()])->out(false),
        );
    }

    /**
     * Users who may manage or use a document may download its file, others may not.
     */
    public function test_get_downloadable_file(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $service = \core\di::get(document_file_service::class);
        $document = $this->generator->create_source(['contextid' => $this->coursecontext->id]);
        $service->save_draft_file($document, $this->generator->create_draft_file('notes.txt', 'Text'));
        $student = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $outsider = $this->getDataGenerator()->create_user();
        $contextid = $this->coursecontext->id;
        $sourceid = $document->get_id();

        $this->assertNotNull($service->get_downloadable_file($contextid, $sourceid, (int) $this->teacher->id));
        $this->assertNotNull($service->get_downloadable_file($contextid, $sourceid, (int) $student->id));
        $this->assertNull($service->get_downloadable_file($contextid, $sourceid, (int) $outsider->id));
        $this->assertNull($service->get_downloadable_file(SYSCONTEXTID, $sourceid, (int) $this->teacher->id));

        // Documents that are not shared with AI cannot be used, so only the users managing them may download the file.
        $document->set_enabled(false);
        $document->store();
        $this->assertNull($service->get_downloadable_file($contextid, $sourceid, (int) $student->id));
        $this->assertNotNull($service->get_downloadable_file($contextid, $sourceid, (int) $this->teacher->id));
    }

    /**
     * Deleting a document deletes its file.
     */
    public function test_delete_source_deletes_file(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $document = $this->generator->create_source(['contextid' => $this->coursecontext->id]);
        \core\di::get(document_file_service::class)->save_draft_file(
            $document,
            $this->generator->create_draft_file('notes.txt', 'Text'),
        );

        \core\di::get(source_deletion_service::class)->delete_source($document);

        $this->assertEmpty(get_file_storage()->get_area_files(
            $this->coursecontext->id,
            'local_ai_content',
            document_file_service::FILEAREA,
            $document->get_id(),
        ));
    }
}
