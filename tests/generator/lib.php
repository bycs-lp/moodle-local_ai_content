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
 * Data generator for local_ai_content plugin.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class local_ai_content_generator extends testing_module_generator {
    /**
     * Create a cache record in the local_ai_content_cache table.
     *
     * @param array $record Optional overrides for the record fields.
     *   - contenthash (string): SHA1 hash, defaults to random.
     *   - extractedcontent (string): Extracted text, defaults to lorem ipsum.
     *   - timecreated (int): Creation timestamp, defaults to now.
     *   - timemodified (int): Modification timestamp, defaults to now.
     *   - timelastaccessed (int): Last accessed timestamp, defaults to now.
     * @return stdClass The inserted database record with id.
     */
    public function create_cache_record(array $record = []): stdClass {
        global $DB;

        $now = time();
        $defaults = [
            'contenthash' => sha1(random_string(20)),
            'extractedcontent' => 'Generated test content ' . random_string(10),
            'timecreated' => $now,
            'timemodified' => $now,
            'timelastaccessed' => $now,
        ];

        $record = array_merge($defaults, $record);
        $obj = (object) $record;
        $obj->id = $DB->insert_record('local_ai_content_cache', $obj);
        return $obj;
    }

    /**
     * Create a source in the local_ai_content_sources table.
     *
     * @param array $record Source fields.
     *   - contextid (int): Context the source is attached to, required.
     *   - sourcetype (string): One of source::TYPE_*, defaults to document.
     *   - cmid (int): Course module id of module sources, defaults to null.
     *   - vecstoreid (int): Vector store instance id holding the vectors, defaults to null (not indexed).
     *   - name (string): Source name, defaults to a generated name.
     *   - content (string): Content of document sources, defaults to null.
     *   - enabled (bool): Whether the source is shared with AI, defaults to true.
     *   - externalcollection (string): Collection of external sources, defaults to null.
     *   - externalmodel (string): Embedding model of external sources, defaults to null.
     * @return \local_ai_content\local\source The stored source.
     */
    public function create_source(array $record): \local_ai_content\local\source {
        $source = new \local_ai_content\local\source();
        $source->set_contextid($record['contextid']);
        $source->set_sourcetype($record['sourcetype'] ?? \local_ai_content\local\source::TYPE_DOCUMENT);
        $source->set_cmid($record['cmid'] ?? null);
        $source->set_vecstoreid($record['vecstoreid'] ?? null);
        $source->set_name($record['name'] ?? 'Test source ' . random_string(5));
        $source->set_content($record['content'] ?? null);
        $source->set_enabled($record['enabled'] ?? true);
        $source->set_externalcollection($record['externalcollection'] ?? null);
        $source->set_externalmodel($record['externalmodel'] ?? null);
        $source->store();
        return $source;
    }

    /**
     * Create the index of a source for an embedding model in the local_ai_content_index table.
     *
     * @param array $record Index fields.
     *   - sourceid (int): Id of the indexed source, required.
     *   - embeddingmodel (string): Name of the embedding model, defaults to 'embedding-model'.
     *   - status (string): One of model_index::STATUS_*, defaults to indexed.
     *   - taskid (int): Id of the indexing task, defaults to null.
     *   - contenthash (string): Hash of the indexed content, defaults to null.
     * @return \local_ai_content\local\model_index The stored index.
     */
    public function create_model_index(array $record): \local_ai_content\local\model_index {
        $index = \local_ai_content\local\model_index::create(
            $record['sourceid'],
            $record['embeddingmodel'] ?? 'embedding-model'
        );
        $index->set_status($record['status'] ?? \local_ai_content\local\model_index::STATUS_INDEXED);
        $index->set_taskid($record['taskid'] ?? null);
        $index->set_contenthash($record['contenthash'] ?? null);
        $index->store();
        return $index;
    }

    /**
     * Create a draft area of the current user containing one file, as uploaded with the file picker.
     *
     * @param string $filename The name of the file, its extension determines the mimetype.
     * @param string $content The content of the file.
     * @return int The draft item id.
     */
    public function create_draft_file(string $filename, string $content): int {
        global $USER;

        $draftitemid = file_get_unused_draft_itemid();
        get_file_storage()->create_file_from_string([
            'contextid' => \core\context\user::instance($USER->id)->id,
            'component' => 'user',
            'filearea' => 'draft',
            'itemid' => $draftitemid,
            'filepath' => '/',
            'filename' => $filename,
        ], $content);
        return $draftitemid;
    }
}
