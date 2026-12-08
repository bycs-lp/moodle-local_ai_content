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

use local_ai_content\local\document_file_service;
use local_ai_content\local\source;

/**
 * Backs up the sources and source selections of courses and activities.
 *
 * The course level contains the course documents with their files and the selections of the course context and of the
 * blocks placed in it, the module level the source of the course module and the selections of the module context and of
 * the blocks placed in it. Vectors, index states and the vector store binding are never backed up, restored sources are
 * not indexed.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class backup_local_ai_content_plugin extends backup_local_plugin {
    /** @var string[] Fields of a backed up source. */
    private const SOURCE_FIELDS = ['name', 'description', 'citation', 'enabled', 'contentlength', 'usermodified',
        'timecreated', 'timemodified'];

    /**
     * Define the course documents and the selections of the course context and its blocks.
     *
     * @return backup_plugin_element The plugin element.
     */
    protected function define_course_plugin_structure(): backup_plugin_element {
        $plugin = $this->get_plugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $plugin->add_child($wrapper);

        $documents = new backup_nested_element('documents');
        $document = new backup_nested_element('document', ['id'], array_merge(['content'], self::SOURCE_FIELDS));
        $wrapper->add_child($documents);
        $documents->add_child($document);
        $document->set_source_sql(
            "SELECT id, content, " . implode(', ', self::SOURCE_FIELDS) . "
               FROM {local_ai_content_sources}
              WHERE contextid = :contextid AND sourcetype = :document
           ORDER BY id",
            ['contextid' => backup::VAR_CONTEXTID, 'document' => backup_helper::is_sqlparam(source::TYPE_DOCUMENT)],
        );
        $document->annotate_ids('user', 'usermodified');
        $document->annotate_files('local_ai_content', document_file_service::FILEAREA, 'id');

        $this->add_selections($wrapper);
        return $plugin;
    }

    /**
     * Define the source of the course module and the selections of the module context and its blocks.
     *
     * @return backup_plugin_element The plugin element.
     */
    protected function define_module_plugin_structure(): backup_plugin_element {
        $plugin = $this->get_plugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $plugin->add_child($wrapper);

        $modulesource = new backup_nested_element('source', ['id'], self::SOURCE_FIELDS);
        $wrapper->add_child($modulesource);
        $modulesource->set_source_sql(
            "SELECT id, " . implode(', ', self::SOURCE_FIELDS) . "
               FROM {local_ai_content_sources}
              WHERE cmid = :cmid AND sourcetype = :module",
            ['cmid' => backup::VAR_MODID, 'module' => backup_helper::is_sqlparam(source::TYPE_MODULE)],
        );
        $modulesource->annotate_ids('user', 'usermodified');

        $this->add_selections($wrapper);
        return $plugin;
    }

    /**
     * Add the selections of the context of the task and of the blocks placed directly in it.
     *
     * @param backup_nested_element $wrapper The element to add the selections to.
     */
    private function add_selections(backup_nested_element $wrapper): void {
        $selections = new backup_nested_element('selections');
        $selection = new backup_nested_element('selection', ['id'], ['contextid', 'sourceid', 'mode']);
        $wrapper->add_child($selections);
        $selections->add_child($selection);
        $selection->set_source_sql(
            "SELECT sel.id, sel.contextid, sel.sourceid, sel.mode
               FROM {local_ai_content_selection} sel
              WHERE sel.contextid = :contextid
                    OR sel.contextid IN (SELECT ctx.id
                                           FROM {context} ctx
                                           JOIN {block_instances} bi ON bi.id = ctx.instanceid
                                          WHERE ctx.contextlevel = :blocklevel AND bi.parentcontextid = :parentcontextid)
           ORDER BY sel.id",
            [
                'contextid' => backup::VAR_CONTEXTID,
                'blocklevel' => backup_helper::is_sqlparam(CONTEXT_BLOCK),
                'parentcontextid' => backup::VAR_CONTEXTID,
            ],
        );
    }
}
