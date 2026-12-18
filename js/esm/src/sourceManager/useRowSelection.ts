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
 * React hook keeping the rows selected for bulk actions in the source management.
 *
 * @module     local_ai_content/sourceManager/useRowSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useState} from 'react';
import type {SourceOverview} from '../api/types';
import {isIndexable, setIds} from './helpers';

/**
 * Keep the selected activities and documents.
 *
 * @param payload The listed sources.
 * @returns The selected ids, the selected rows still listed and the callbacks changing the selection.
 */
export function useRowSelection(payload: SourceOverview) {
    const [selectedCmIds, setSelectedCmIds] = useState<Set<number>>(new Set());
    const [selectedDocumentIds, setSelectedDocumentIds] = useState<Set<number>>(new Set());

    const {modules, courseDocuments, globalDocuments} = payload;
    // Only rows still present and editable count, e.g. a selected document may have been deleted meanwhile.
    const editableDocuments = [...courseDocuments, ...globalDocuments].filter(row => row.canEdit);
    const selectedModules = modules.filter(row => selectedCmIds.has(row.cmId));
    const selectedDocuments = editableDocuments.filter(row => selectedDocumentIds.has(row.id));
    const selectedRows = [...selectedModules, ...selectedDocuments.map(row => ({...row, sourceId: row.id}))];
    // Activities whose content cannot be read anymore would fail again.
    const indexableSourceIds = selectedRows
        .filter(row => !('readable' in row) || row.readable)
        .filter(row => isIndexable(row.enabled, row.indexState, payload.indexingAvailable))
        .map(row => row.sourceId);

    return {
        selectedCmIds,
        selectedDocumentIds,
        editableDocuments,
        selectedModules,
        selectedDocuments,
        selectedRows,
        indexableSourceIds,
        selectModules(ids: number[], select: boolean) {
            setSelectedCmIds(current => setIds(current, ids, select));
        },
        selectDocuments(ids: number[], select: boolean) {
            setSelectedDocumentIds(current => setIds(current, ids, select));
        },
        clear() {
            setSelectedCmIds(new Set());
            setSelectedDocumentIds(new Set());
        },
    };
}
