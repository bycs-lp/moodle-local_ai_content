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
 * React hook building the screen reader announcement of changed indexing states.
 *
 * @module     local_ai_content/source_manager/use_status_announcements
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, useState} from 'react';
import type {IndexState, SourceOverview} from '../api/types';
import {pluginString} from '../strings';

/** Up to this number of changed sources each one is announced by name, above only their number. */
const MAX_NAMED_ANNOUNCEMENTS = 3;

/** A listed source with an index, i.e. with a status shown on the page. */
type StatusRow = {
    id: number;
    name: string;
    state: IndexState;
};

/**
 * Return the sources of the page showing an indexing status.
 *
 * @param payload The listed sources.
 * @returns The shared sources with an index.
 */
const getStatusRows = ({modules, courseDocuments, globalDocuments}: SourceOverview): StatusRow[] => [
    ...modules.filter(row => row.sourceId > 0 && row.enabled && row.indexState.hasIndex)
        .map(row => ({id: row.sourceId, name: row.name, state: row.indexState})),
    ...[...courseDocuments, ...globalDocuments].filter(row => row.enabled && row.indexState.hasIndex)
        .map(row => ({id: row.id, name: row.name, state: row.indexState})),
];

/**
 * Announce the indexing states that changed since the previous payload, e.g. queued, done or failed.
 *
 * The states change while polling without any user action, so the badges alone are not noticed by screen reader users.
 * The states of the first payload are not announced.
 *
 * @param payload The listed sources.
 * @returns The text for a polite live region, empty if nothing changed yet.
 */
export function useStatusAnnouncements(payload: SourceOverview): string {
    const [announcement, setAnnouncement] = useState<string>('');
    /** The status of each source with an index in the previous payload, null before the first payload. */
    const previousReference = useRef<Map<number, IndexState['status']> | null>(null);

    useEffect(() => {
        const rows = getStatusRows(payload);
        const previous = previousReference.current;
        previousReference.current = new Map(rows.map(row => [row.id, row.state.status]));
        if (previous === null) {
            return;
        }

        const changed = rows.filter(row => previous.get(row.id) !== row.state.status);
        if (changed.length === 0) {
            return;
        }

        const texts = changed.length > MAX_NAMED_ANNOUNCEMENTS
            ? [pluginString('manager_statuschangedcount', changed.length)]
            : changed.map(async row => pluginString('manager_statuschanged', {name: row.name, status: row.state.statusLabel}));
        void Promise.all(texts).then(result => {
            setAnnouncement(result.join(' '));
        });
    }, [payload]);

    return announcement;
}
