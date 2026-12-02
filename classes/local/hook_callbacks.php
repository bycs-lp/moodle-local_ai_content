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

use core\hook\di_configuration;
use core_backup\hook\after_restore_root_define_settings;
use core_course\hook\before_course_deleted;
use local_ai_content\local\backend\ai_backend;
use local_ai_content\local\backend\config;
use local_ai_content\local\backup\restore_source_service;
use local_ai_manager\hook\additional_prompt_context;
use local_ai_manager\hook\additional_request_options;
use local_ai_manager\hook\before_vecstore_instance_deleted;
use local_ai_manager\hook\vecstore_usage;

/**
 * Hook callbacks for local_ai_content.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class hook_callbacks {
    /**
     * Configure DI container with the appropriate AI backend implementation.
     *
     * Delegates backend instantiation to the config class which maintains
     * the mapping between setting values and backend implementations.
     *
     * @param di_configuration $hook The DI configuration hook.
     */
    public static function configure_di(di_configuration $hook): void {
        $hook->add_definition(
            id: ai_backend::class,
            definition: fn() => config::create_backend(),
        );
    }

    /**
     * Report the sources depending on a vector store instance.
     *
     * @param vecstore_usage $hook The hook.
     */
    public static function vecstore_usage(vecstore_usage $hook): void {
        $usage = \core\di::get(source_deletion_service::class)->get_vecstore_usage($hook->instance->get_id());
        if ($usage['sources'] > 0) {
            $hook->add_usage_description(
                'local_ai_content',
                get_string('vecstoreusage_sources', 'local_ai_content', $usage['sources'])
            );
        }
        if ($usage['externalsources'] > 0) {
            $hook->add_usage_description(
                'local_ai_content',
                get_string('vecstoreusage_externalsources', 'local_ai_content', $usage['externalsources'])
            );
        }
    }

    /**
     * Detach all sources from a vector store instance before it is deleted.
     *
     * @param before_vecstore_instance_deleted $hook The hook.
     */
    public static function before_vecstore_instance_deleted(before_vecstore_instance_deleted $hook): void {
        \core\di::get(source_deletion_service::class)->release_vecstore($hook->instance->get_id(), $hook->deletevectors, true);
    }

    /**
     * Register the request options evaluated when adding the content of the selected sources to an AI request.
     *
     * @param additional_request_options $hook The hook.
     */
    public static function additional_request_options(additional_request_options $hook): void {
        $hook->add_option(rag_manager::OPTION_SOURCEIDS, PARAM_SEQUENCE);
        $hook->add_option(
            rag_manager::OPTION_MAXRETRIEVEDCHARS,
            PARAM_INT,
            static function (int $maxretrievedchars): void {
                if ($maxretrievedchars < 1) {
                    throw new \coding_exception('Option ' . rag_manager::OPTION_MAXRETRIEVEDCHARS . ' must be a positive number');
                }
            }
        );
    }

    /**
     * Add the content retrieved from the selected sources (RAG) as context to an AI request.
     *
     * @param additional_prompt_context $hook The hook.
     */
    public static function additional_prompt_context(additional_prompt_context $hook): void {
        \core\di::get(rag_manager::class)->add_rag_context($hook);
    }

    /**
     * Delete all sources of a course (activities and course documents) before the course is deleted.
     *
     * Selections of block instances inside the course are removed when the blocks are deleted.
     *
     * @param before_course_deleted $hook The hook.
     */
    public static function before_course_deleted(before_course_deleted $hook): void {
        \core\di::get(source_deletion_service::class)->delete_sources_in_context(
            \context_course::instance($hook->course->id)->id
        );
    }

    /**
     * Add the restore settings of the sources.
     *
     * The setting whether sources are restored is locked off when restoring into an existing course without the capability
     * to manage its sources. In a new course the restoring user is enrolled during the restore, the capability is checked
     * then. The hidden setting whether references to sources of courses are kept can be changed by other plugins.
     *
     * @param after_restore_root_define_settings $hook The hook.
     */
    public static function after_restore_root_define_settings(after_restore_root_define_settings $hook): void {
        $task = $hook->task;

        $sources = new \restore_generic_setting(restore_source_service::SETTING_SOURCES, \base_setting::IS_BOOLEAN, true);
        $sources->set_ui(new \backup_setting_ui_checkbox($sources, get_string('rootsettingsources', 'local_ai_content')));
        if (
            (int) $task->get_target() !== \backup::TARGET_NEW_COURSE
            && !has_capability(
                'local/ai_content:managesources',
                \context_course::instance($task->get_courseid()),
                $task->get_userid()
            )
        ) {
            $sources->set_value(false);
            $sources->set_status(\base_setting::LOCKED_BY_PERMISSION);
        }
        $task->add_setting($sources);

        $task->add_setting(new \restore_generic_setting(
            restore_source_service::SETTING_COURSEREFERENCES,
            \base_setting::IS_BOOLEAN,
            true,
            \base_setting::HIDDEN
        ));
    }
}
