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

/**
 * Hook callbacks for local_ai_content.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$callbacks = [
    [
        'hook' => \core\hook\di_configuration::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::configure_di',
    ],
    [
        'hook' => \local_ai_manager\hook\vecstore_usage::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::vecstore_usage',
    ],
    [
        'hook' => \local_ai_manager\hook\before_vecstore_instance_deleted::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::before_vecstore_instance_deleted',
    ],
    [
        'hook' => \local_ai_manager\hook\additional_request_options::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::additional_request_options',
    ],
    [
        'hook' => \local_ai_manager\hook\additional_prompt_context::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::additional_prompt_context',
    ],
    [
        'hook' => \core_course\hook\before_course_deleted::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::before_course_deleted',
    ],
    [
        'hook' => \core_backup\hook\after_restore_root_define_settings::class,
        'callback' => \local_ai_content\local\hook_callbacks::class . '::after_restore_root_define_settings',
    ],
];
