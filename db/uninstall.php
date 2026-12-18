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
 * Uninstall steps of local_ai_content.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Delete the vectors of our sources from the vector stores, they contain the original texts (possibly personal data).
 *
 * Runs before the plugin's tables and adhoc tasks are deleted. Vectors which could not be deleted are reported as
 * warnings, they must not block the uninstallation.
 *
 * @return bool Always true.
 */
function xmldb_local_ai_content_uninstall(): bool {
    global $OUTPUT;

    $deletionservice = \core\di::get(\local_ai_content\local\source_deletion_service::class);
    foreach ($deletionservice->delete_all_vectors() as $vecstoreid => $error) {
        echo $OUTPUT->notification(
            get_string('uninstall_vectorsnotdeleted', 'local_ai_content', ['vecstoreid' => $vecstoreid, 'error' => $error]),
            \core\output\notification::NOTIFY_WARNING,
        );
    }
    return true;
}
