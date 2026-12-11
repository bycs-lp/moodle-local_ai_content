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

namespace local_ai_content\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;

/**
 * Privacy provider for local_ai_content.
 *
 * The plugin caches the extracted text of processed files by content hash. The cache has no user
 * reference. An entry is removed when no file with this content remains or when the cache lifetime
 * expires. If the cache lifetime is 0, nothing is cached.
 *
 * Sources, their indexes and the source selections of contexts store the user who last modified them. They belong to
 * their context and are used by all users of it, so deleting the data of a user anonymises them instead of deleting them.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Andreas Wagner
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \core_privacy\local\request\core_userlist_provider,
    \core_privacy\local\request\plugin\provider {
    /**
     * Describe the data stored by this plugin.
     *
     * @param collection $collection The collection to add the metadata to.
     * @return collection The updated collection.
     */
    #[\Override]
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table('local_ai_content_cache', [
            'contenthash' => 'privacy:metadata:cache:contenthash',
            'extractedcontent' => 'privacy:metadata:cache:extractedcontent',
            'timecreated' => 'privacy:metadata:cache:timecreated',
        ], 'privacy:metadata:cache');
        $collection->add_database_table('local_ai_content_sources', [
            'name' => 'privacy:metadata:sources:name',
            'usermodified' => 'privacy:metadata:usermodified',
            'timecreated' => 'privacy:metadata:timecreated',
            'timemodified' => 'privacy:metadata:timemodified',
        ], 'privacy:metadata:sources');
        $collection->add_database_table('local_ai_content_index', [
            'sourceid' => 'privacy:metadata:sourceid',
            'embeddingmodel' => 'privacy:metadata:index:embeddingmodel',
            'usermodified' => 'privacy:metadata:index:usermodified',
            'timemodified' => 'privacy:metadata:timemodified',
        ], 'privacy:metadata:index');
        return $collection->add_database_table('local_ai_content_selection', [
            'sourceid' => 'privacy:metadata:sourceid',
            'mode' => 'privacy:metadata:selection:mode',
            'usermodified' => 'privacy:metadata:usermodified',
            'timemodified' => 'privacy:metadata:timemodified',
        ], 'privacy:metadata:selection');
    }

    /**
     * Get the list of contexts that contain user information for the specified user.
     *
     * @param int $userid The user to search.
     * @return contextlist The contexts of the sources, indexes and selections modified by the user.
     */
    #[\Override]
    public static function get_contexts_for_userid(int $userid): contextlist {
        $contextlist = new contextlist();
        $params = ['userid' => $userid];
        $contextlist->add_from_sql(
            "SELECT s.contextid FROM {local_ai_content_sources} s WHERE s.usermodified = :userid",
            $params,
        );
        $contextlist->add_from_sql(
            "SELECT s.contextid
               FROM {local_ai_content_index} i
               JOIN {local_ai_content_sources} s ON s.id = i.sourceid
              WHERE i.usermodified = :userid",
            $params,
        );
        $contextlist->add_from_sql(
            "SELECT sel.contextid FROM {local_ai_content_selection} sel WHERE sel.usermodified = :userid",
            $params,
        );
        return $contextlist;
    }

    /**
     * Get the list of users who have data within a context.
     *
     * @param userlist $userlist The userlist containing the list of users who have data in this context/plugin combination.
     */
    #[\Override]
    public static function get_users_in_context(userlist $userlist): void {
        $params = ['contextid' => $userlist->get_context()->id];
        $userlist->add_from_sql(
            'usermodified',
            "SELECT s.usermodified FROM {local_ai_content_sources} s WHERE s.contextid = :contextid",
            $params
        );
        $userlist->add_from_sql(
            'usermodified',
            "SELECT i.usermodified
               FROM {local_ai_content_index} i
               JOIN {local_ai_content_sources} s ON s.id = i.sourceid
              WHERE s.contextid = :contextid",
            $params
        );
        $userlist->add_from_sql(
            'usermodified',
            "SELECT sel.usermodified FROM {local_ai_content_selection} sel WHERE sel.contextid = :contextid",
            $params
        );
    }

    /**
     * Export the sources, indexes and selections modified by the user in the specified contexts.
     *
     * @param approved_contextlist $contextlist The approved contexts to export information for.
     */
    #[\Override]
    public static function export_user_data(approved_contextlist $contextlist): void {
        global $DB;

        $userid = $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            $params = ['contextid' => $context->id, 'userid' => $userid];
            $sources = $DB->get_records_sql(
                "SELECT s.id, s.name, s.sourcetype, s.timecreated, s.timemodified
                   FROM {local_ai_content_sources} s
                  WHERE s.contextid = :contextid AND s.usermodified = :userid
               ORDER BY s.id",
                $params,
            );
            $indexes = $DB->get_records_sql(
                "SELECT i.id, s.name, i.embeddingmodel, i.status, i.timemodified
                   FROM {local_ai_content_index} i
                   JOIN {local_ai_content_sources} s ON s.id = i.sourceid
                  WHERE s.contextid = :contextid AND i.usermodified = :userid
               ORDER BY i.id",
                $params,
            );
            $selections = $DB->get_records_sql(
                "SELECT sel.id, s.name, sel.mode, sel.timemodified
                   FROM {local_ai_content_selection} sel
                   JOIN {local_ai_content_sources} s ON s.id = sel.sourceid
                  WHERE sel.contextid = :contextid AND sel.usermodified = :userid
               ORDER BY sel.id",
                $params,
            );
            if (empty($sources) && empty($indexes) && empty($selections)) {
                continue;
            }

            writer::with_context($context)->export_data([get_string('pluginname', 'local_ai_content')], (object) [
                'sources' => array_values(array_map(static fn(\stdClass $record): array => [
                    'name' => $record->name,
                    'sourcetype' => $record->sourcetype,
                    'timecreated' => transform::datetime($record->timecreated),
                    'timemodified' => transform::datetime($record->timemodified),
                ], $sources)),
                'indexes' => array_values(array_map(static fn(\stdClass $record): array => [
                    'source' => $record->name,
                    'embeddingmodel' => $record->embeddingmodel,
                    'status' => $record->status,
                    'timemodified' => transform::datetime($record->timemodified),
                ], $indexes)),
                'selections' => array_values(array_map(static fn(\stdClass $record): array => [
                    'source' => $record->name,
                    'mode' => $record->mode,
                    'timemodified' => transform::datetime($record->timemodified),
                ], $selections)),
            ]);
        }
    }

    /**
     * Anonymise the sources, indexes and selections of all users in the specified context.
     *
     * @param \context $context The specific context to delete data for.
     */
    #[\Override]
    public static function delete_data_for_all_users_in_context(\context $context): void {
        self::anonymise($context->id, null);
    }

    /**
     * Anonymise the sources, indexes and selections modified by the user in the specified contexts.
     *
     * @param approved_contextlist $contextlist The approved contexts and user information to delete information for.
     */
    #[\Override]
    public static function delete_data_for_user(approved_contextlist $contextlist): void {
        foreach ($contextlist->get_contexts() as $context) {
            self::anonymise($context->id, [(int) $contextlist->get_user()->id]);
        }
    }

    /**
     * Anonymise the sources, indexes and selections modified by the users in a single context.
     *
     * @param approved_userlist $userlist The approved context and user information to delete information for.
     */
    #[\Override]
    public static function delete_data_for_users(approved_userlist $userlist): void {
        $userids = $userlist->get_userids();
        if (!empty($userids)) {
            self::anonymise($userlist->get_context()->id, $userids);
        }
    }

    /**
     * Remove the reference to the users who modified the sources, indexes and selections of a context.
     *
     * The records are kept, as they belong to the context and are used by all of its users.
     *
     * @param int $contextid The context id.
     * @param ?int[] $userids The users to anonymise, null for all users.
     */
    private static function anonymise(int $contextid, ?array $userids): void {
        global $DB;

        $params = ['contextid' => $contextid];
        $usersql = '';
        if ($userids !== null) {
            [$insql, $userparams] = $DB->get_in_or_equal($userids, SQL_PARAMS_NAMED, 'user');
            $usersql = " AND usermodified {$insql}";
            $params += $userparams;
        }
        $DB->set_field_select('local_ai_content_sources', 'usermodified', 0, "contextid = :contextid{$usersql}", $params);
        $DB->set_field_select(
            'local_ai_content_index',
            'usermodified',
            0,
            "sourceid IN (SELECT id FROM {local_ai_content_sources} WHERE contextid = :contextid){$usersql}",
            $params
        );
        $DB->set_field_select('local_ai_content_selection', 'usermodified', 0, "contextid = :contextid{$usersql}", $params);
    }
}
