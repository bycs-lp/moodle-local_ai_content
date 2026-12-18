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

use local_ai_content\local\backup\restore_source_service;
use local_ai_content\local\document_file_service;

/**
 * Restores the sources and source selections of courses and activities.
 *
 * The course documents and module sources are restored as copies. The selections are restored after all contexts and
 * sources have been restored, see {@see restore_source_service::restore_selection()}. Nothing is restored if the
 * restoring user cannot manage the sources of the target course.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_local_ai_content_plugin extends restore_local_plugin {
    /** @var string Mapping of the old to the new (or reused) source ids. */
    private const MAPPING_SOURCE = 'local_ai_content_source';

    /** @var array<int, array<int, string>> Backed up selection modes by old source id, indexed by old context id. */
    private array $selections = [];

    /** @var ?bool Whether sources are restored, null if not checked yet. */
    private ?bool $enabled = null;

    /**
     * Define the paths of the course documents and the selections at course level.
     *
     * @return restore_path_element[] The paths.
     */
    protected function define_course_plugin_structure(): array {
        return [
            new restore_path_element('local_ai_content_document', $this->get_pathfor('/documents/document')),
            new restore_path_element('local_ai_content_selection', $this->get_pathfor('/selections/selection')),
        ];
    }

    /**
     * Define the paths of the module source and the selections at module level.
     *
     * @return restore_path_element[] The paths.
     */
    protected function define_module_plugin_structure(): array {
        return [
            new restore_path_element('local_ai_content_source', $this->get_pathfor('/source')),
            new restore_path_element('local_ai_content_selection', $this->get_pathfor('/selections/selection')),
        ];
    }

    /**
     * Restore a course document.
     *
     * Identical documents of an existing target course are reused.
     *
     * @param array $data The backed up document.
     */
    public function process_local_ai_content_document(array $data): void {
        if (!$this->is_enabled()) {
            return;
        }
        $data = (object) $data;
        $newid = \core\di::get(restore_source_service::class)->restore_document(
            $this->get_restoreid(),
            $this->get_course_contextid(),
            $data,
            $this->resolve_usermodified((int) $data->usermodified),
            (int) $this->task->get_target() !== backup::TARGET_NEW_COURSE,
        );
        // The files are restored into the file area of the restored document, see after_execute_course().
        $this->set_mapping(self::MAPPING_SOURCE, $data->id, $newid, true);
    }

    /**
     * Restore the files of the restored course documents.
     *
     * Files of reused documents are only added if the document has no file with the same name, so a reused document keeps
     * its file.
     */
    public function after_execute_course(): void {
        $this->add_related_files('local_ai_content', document_file_service::FILEAREA, self::MAPPING_SOURCE);
    }

    /**
     * Restore the source of the restored course module.
     *
     * @param array $data The backed up module source.
     */
    public function process_local_ai_content_source(array $data): void {
        if (!$this->is_enabled()) {
            return;
        }
        $data = (object) $data;
        $newid = \core\di::get(restore_source_service::class)->restore_module_source(
            $this->get_course_contextid(),
            $this->task->get_moduleid(),
            $data,
            $this->resolve_usermodified((int) $data->usermodified),
        );
        $this->set_mapping(self::MAPPING_SOURCE, $data->id, $newid);
    }

    /**
     * Collect a backed up selection entry, the selections are restored after all sources and contexts have been restored.
     *
     * @param array $data The backed up selection entry.
     */
    public function process_local_ai_content_selection(array $data): void {
        $this->selections[(int) $data['contextid']][(int) $data['sourceid']] = (string) $data['mode'];
    }

    /**
     * Restore the selections of the course context and its blocks.
     */
    public function after_restore_course(): void {
        $this->restore_selections();
    }

    /**
     * Restore the selections of the module context and its blocks.
     */
    public function after_restore_module(): void {
        $this->restore_selections();
    }

    /**
     * Restore the collected selections into the restored contexts, selections of contexts not restored are dropped.
     */
    private function restore_selections(): void {
        if (!$this->is_enabled()) {
            return;
        }
        $service = \core\di::get(restore_source_service::class);
        $coursereferences = (bool) $this->get_setting_value(restore_source_service::SETTING_COURSEREFERENCES);
        foreach ($this->selections as $oldcontextid => $modes) {
            $newcontextid = $this->get_mappingid('context', $oldcontextid);
            if (!$newcontextid) {
                continue;
            }
            $mappedids = [];
            foreach (array_keys($modes) as $oldsourceid) {
                $newsourceid = $this->get_mappingid(self::MAPPING_SOURCE, $oldsourceid);
                if ($newsourceid) {
                    $mappedids[$oldsourceid] = (int) $newsourceid;
                }
            }
            $service->restore_selection(
                (int) $newcontextid,
                $modes,
                $mappedids,
                $this->task->is_samesite(),
                $coursereferences,
                $this->task->get_userid()
            );
        }
    }

    /**
     * Whether sources and selections are restored.
     *
     * They are restored if the restore setting is on and the restoring user can manage the sources of the target course,
     * as restoring them shares content with AI. The capability is checked at execution time, when the restoring user of a
     * new course has already been enrolled.
     *
     * @return bool True if sources and selections are restored.
     */
    private function is_enabled(): bool {
        if ($this->enabled === null) {
            // The settings are added by a hook callback, which is not run if the hook manager has been replaced (e.g. in tests).
            $this->enabled = $this->task->setting_exists(restore_source_service::SETTING_SOURCES)
                && $this->get_setting_value(restore_source_service::SETTING_SOURCES)
                && has_capability(
                    'local/ai_content:managesources',
                    context_course::instance($this->task->get_courseid()),
                    $this->task->get_userid()
                );
        }
        return $this->enabled;
    }

    /**
     * Return the context id of the target course.
     *
     * @return int The context id.
     */
    private function get_course_contextid(): int {
        return context_course::instance($this->task->get_courseid())->id;
    }

    /**
     * Resolve the user who modified a restored source.
     *
     * @param int $olduserid The user id stored in the backup.
     * @return int The user id, see {@see restore_source_service::resolve_usermodified()}.
     */
    private function resolve_usermodified(int $olduserid): int {
        $mappeduserid = $this->get_mappingid('user', $olduserid);
        return \core\di::get(restore_source_service::class)->resolve_usermodified(
            $olduserid,
            $mappeduserid ? (int) $mappeduserid : null,
            $this->task->is_samesite(),
            $this->task->get_userid(),
        );
    }
}
