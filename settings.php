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
 * Admin settings for local_ai_content.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

if ($hassiteconfig) {
    // Create category for AI Content Manager.
    $ADMIN->add('localplugins', new admin_category(
        'local_ai_content_category',
        get_string('pluginname', 'local_ai_content')
    ));

    $settings = new admin_settingpage('local_ai_content', get_string('settings'));

    // AI backend selection.
    $settings->add(new admin_setting_configselect(
        'local_ai_content/backend',
        get_string('backend', 'local_ai_content'),
        get_string('backend_desc', 'local_ai_content'),
        \local_ai_content\local\backend\config::DEFAULT_BACKEND,
        \local_ai_content\local\backend\config::get_backend_options()
    ));

    // Cache TTL in days.
    $settings->add(new admin_setting_configtext(
        'local_ai_content/cachettl',
        get_string('cachettl', 'local_ai_content'),
        get_string('cachettl_desc', 'local_ai_content'),
        '90',
        PARAM_INT
    ));

    // Extraction prompt for AI image-to-text requests.
    $settings->add(new admin_setting_configtextarea(
        'local_ai_content/extractionprompt',
        get_string('extractionprompt', 'local_ai_content'),
        get_string('extractionprompt_desc', 'local_ai_content'),
        get_string('extractionprompt_default', 'local_ai_content')
    ));

    // Maximum length of the content retrieved for RAG. The minimum similarity is a property of the embedding model.
    $settings->add(new admin_setting_configtext(
        'local_ai_content/ragmaxretrievedchars',
        get_string('ragmaxretrievedchars', 'local_ai_content'),
        get_string('ragmaxretrievedchars_desc', 'local_ai_content'),
        '10000',
        PARAM_INT
    ));

    // Lengths above which the source selection warns about adding the complete content of sources to AI requests.
    $settings->add(new admin_setting_configtext(
        'local_ai_content/fullcontentwarnchars',
        get_string('fullcontentwarnchars', 'local_ai_content'),
        get_string('fullcontentwarnchars_desc', 'local_ai_content'),
        '15000',
        PARAM_INT
    ));
    $settings->add(new admin_setting_configtext(
        'local_ai_content/fullcontenttotalwarnchars',
        get_string('fullcontenttotalwarnchars', 'local_ai_content'),
        get_string('fullcontenttotalwarnchars_desc', 'local_ai_content'),
        '100000',
        PARAM_INT
    ));

    // Number of chunks embedded in one request when indexing a source.
    $settings->add(new admin_setting_configtext(
        'local_ai_content/embeddingbatchsize',
        get_string('embeddingbatchsize', 'local_ai_content'),
        get_string('embeddingbatchsize_desc', 'local_ai_content'),
        '32',
        PARAM_INT
    ));

    // Maximum size of a file a document source is created from, additionally limited by the site and course limits.
    $settings->add(new admin_setting_configselect(
        'local_ai_content/documentmaxbytes',
        get_string('documentmaxbytes', 'local_ai_content'),
        get_string('documentmaxbytes_desc', 'local_ai_content'),
        0,
        get_max_upload_sizes($CFG->maxbytes)
    ));

    $ADMIN->add('local_ai_content_category', $settings);

    // Test extraction admin page.
    $ADMIN->add('local_ai_content_category', new admin_externalpage(
        'local_ai_content_test_extraction',
        get_string('test_extraction', 'local_ai_content'),
        new moodle_url('/local/ai_content/test_document_extraction.php'),
        'local/ai_content:testextraction'
    ));
}
