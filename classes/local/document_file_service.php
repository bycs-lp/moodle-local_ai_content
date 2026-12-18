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
 * Service managing the files of document sources created from an uploaded file.
 *
 * The file is kept in the file area of the source (itemid = source id), its text is extracted into the content of the
 * source by the indexing task. The content of a document with a file is therefore empty until the text has been extracted
 * and cannot be edited, replacing the file resets it.
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class document_file_service {
    /** @var string The file area of the files of document sources. */
    public const FILEAREA = 'document';

    /** @var string The component of the file area. */
    private const COMPONENT = 'local_ai_content';

    /** @var string The field of a draft item id in the REST API, reported in validation failures. */
    private const FIELD_DRAFTITEMID = 'draftItemId';

    /**
     * Constructor.
     */
    public function __construct(
        /** @var access_guard Enforces the access rules. */
        private readonly access_guard $accessguard,
        /** @var source_access Decides which sources a user may use. */
        private readonly source_access $sourceaccess,
    ) {
    }

    /**
     * Return the extractor of the text of files.
     *
     * It is not injected: creating it creates the configured AI backend, which reads the plugin config. This service is a
     * dependency of the REST route classes, which the router creates before the database is available.
     *
     * @return document_extractor The extractor.
     */
    private function get_extractor(): document_extractor {
        return \core\di::get(document_extractor::class);
    }

    /**
     * Return the file types the text can be extracted from, for the file picker.
     *
     * @return string[] The extensions with leading dot, see {@see document_extractor::get_supported_types()}.
     */
    public function get_accepted_types(): array {
        return $this->get_extractor()->get_supported_types();
    }

    /**
     * Return the maximum size of a document file uploaded in a course.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @return int The maximum size in bytes, limited by the site, the course and the admin setting documentmaxbytes.
     */
    public function get_max_bytes(\core\context\course $coursecontext): int {
        global $CFG;
        $course = get_course($coursecontext->instanceid);
        // Config value, 0 (not set) means the limits of the site and the course apply.
        $pluginmaxbytes = (int) get_config('local_ai_content', 'documentmaxbytes');
        return (int) get_user_max_upload_file_size($coursecontext, $CFG->maxbytes, $course->maxbytes, $pluginmaxbytes);
    }

    /**
     * Return the single file of a draft area of the current user, after checking its size and type.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param int $draftitemid The draft item id.
     * @return \stored_file The draft file.
     * @throws validation_failed_exception If the draft area does not contain exactly one file, or the file is too large or
     *     its text cannot be extracted.
     */
    public function get_valid_draft_file(\core\context\course $coursecontext, int $draftitemid): \stored_file {
        global $USER;
        $files = get_file_storage()->get_area_files(
            \core\context\user::instance($USER->id)->id,
            'user',
            'draft',
            $draftitemid,
            'id',
            false,
        );
        if (count($files) !== 1) {
            throw new validation_failed_exception(self::FIELD_DRAFTITEMID, validation_failed_exception::CODE_REQUIRED);
        }
        $file = reset($files);
        $maxbytes = $this->get_max_bytes($coursecontext);
        if (($maxbytes > 0 && $file->get_filesize() > $maxbytes) || !$this->get_extractor()->is_file_supported($file)) {
            throw new validation_failed_exception(self::FIELD_DRAFTITEMID, validation_failed_exception::CODE_INVALID);
        }
        return $file;
    }

    /**
     * Replace the file of a document source with the file of a draft area and reset its content.
     *
     * The text of the new file is extracted by the next indexing run, see {@see self::extract_text()}.
     *
     * @param source $source The stored document source.
     * @param int $draftitemid The draft item id, see {@see self::get_valid_draft_file()}.
     */
    public function save_draft_file(source $source, int $draftitemid): void {
        file_save_draft_area_files(
            $draftitemid,
            $source->get_contextid(),
            self::COMPONENT,
            self::FILEAREA,
            $source->get_id(),
            ['subdirs' => 0, 'maxfiles' => 1],
        );
        $source->set_content('');
        $source->store();
    }

    /**
     * Return the file of a document source.
     *
     * @param source $source The source.
     * @return ?\stored_file The file, null if the source is no document created from a file.
     */
    public function get_file(source $source): ?\stored_file {
        return $this->get_files([$source])[$source->get_id()] ?? null;
    }

    /**
     * Return the files of several document sources with one query.
     *
     * @param source[] $sources The sources.
     * @return array<int, \stored_file> The files indexed by source id, only for documents created from a file.
     */
    public function get_files(array $sources): array {
        global $DB;
        $sourcebyid = [];
        foreach ($sources as $source) {
            if ($source->get_sourcetype() === source::TYPE_DOCUMENT) {
                $sourcebyid[$source->get_id()] = $source;
            }
        }
        if (empty($sourcebyid)) {
            return [];
        }

        [$insql, $params] = $DB->get_in_or_equal(array_keys($sourcebyid), SQL_PARAMS_NAMED);
        $records = $DB->get_records_select(
            'files',
            "component = :component AND filearea = :filearea AND itemid {$insql} AND filename <> '.'",
            $params + ['component' => self::COMPONENT, 'filearea' => self::FILEAREA],
        );
        $fs = get_file_storage();
        $files = [];
        foreach ($records as $record) {
            // The item id is only unique together with the context of the source.
            if ((int) $record->contextid === $sourcebyid[$record->itemid]->get_contextid()) {
                $files[(int) $record->itemid] = $fs->get_file_instance($record);
            }
        }
        return $files;
    }

    /**
     * Return the download URL of the file of a document source.
     *
     * @param \stored_file $file The file, see {@see self::get_file()}.
     * @return \moodle_url The URL.
     */
    public function get_file_url(\stored_file $file): \moodle_url {
        return \moodle_url::make_pluginfile_url(
            $file->get_contextid(),
            self::COMPONENT,
            self::FILEAREA,
            $file->get_itemid(),
            $file->get_filepath(),
            $file->get_filename(),
        );
    }

    /**
     * Whether the text of the file of a document source still has to be extracted.
     *
     * @param source $source The source.
     * @return bool True if the source has a file and no content yet.
     */
    public function has_pending_extraction(source $source): bool {
        return (string) $source->get_content() === '' && $this->get_file($source) !== null;
    }

    /**
     * Extract the text of the file of a document source into its content.
     *
     * The extraction uses the AI tools of the current user and is cached by the content hash of the file.
     *
     * @param source $source The document source with a file, see {@see self::has_pending_extraction()}.
     * @throws \moodle_exception If the source has no file or the text cannot be extracted.
     */
    public function extract_text(source $source): void {
        global $USER;
        $file = $this->get_file($source);
        if ($file === null) {
            throw new \moodle_exception('error_documentfilemissing', 'local_ai_content');
        }
        $source->set_content(
            $this->get_extractor()->extract_text_from_file($file, $source->get_contextid(), (int) $USER->id, self::COMPONENT)
        );
        $source->store();
    }

    /**
     * Return the file of a document source if a user may download it.
     *
     * Users who may manage the source and users who may use it with AI features may download the file.
     *
     * @param int $contextid The context id of the requested file.
     * @param int $sourceid The id of the source (item id of the file).
     * @param int $userid The user.
     * @return ?\stored_file The file, null if it does not exist or the user may not download it.
     */
    public function get_downloadable_file(int $contextid, int $sourceid, int $userid): ?\stored_file {
        $source = source::get_record(['id' => $sourceid]);
        if ($source === null || $source->get_contextid() !== $contextid) {
            return null;
        }
        $file = $this->get_file($source);
        if ($file === null) {
            return null;
        }
        $mayuse = !empty($this->sourceaccess->filter_usable([$source], $userid));
        return $mayuse || $this->accessguard->can_manage_source($source, $userid) ? $file : null;
    }

    /**
     * Delete the files of document sources.
     *
     * @param array<int, int> $contextidbysourceid The context ids of the document sources indexed by source id.
     */
    public function delete_files(array $contextidbysourceid): void {
        $fs = get_file_storage();
        foreach ($contextidbysourceid as $sourceid => $contextid) {
            $fs->delete_area_files($contextid, self::COMPONENT, self::FILEAREA, $sourceid);
        }
    }
}
