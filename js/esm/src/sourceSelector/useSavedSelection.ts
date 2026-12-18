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
 * React hook editing the source selection of a context and saving it via the REST API, used by the selector in a modal and
 * the selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useSavedSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useRef, useState} from 'react';
import type {SelectionMode} from '../api/types';
import {loadSourceSelection, saveSelection} from './dataManager';
import {type SelectionEditor, useSelectionEditor} from './useSelectionEditor';

/** The selection editor with saving via the REST API. */
export type SavedSelectionHandle = {
    /** The editor; refreshing is skipped while a save is running. */
    editor: SelectionEditor;
    /** Whether a save is running; the selection cannot be edited meanwhile. */
    saving: boolean;
    /**
     * Store the edited selection.
     *
     * @returns Whether the selection was stored.
     */
    save: () => Promise<boolean>;
};

/**
 * Edit the source selection of a context and save it via the REST API.
 *
 * @param contextId The context whose sources are selected.
 * @param defaultMode How a newly selected source is used, if the source supports it.
 * @returns The editor, whether a save is running and the function saving.
 */
export function useSavedSelection(contextId: number, defaultMode: SelectionMode): SavedSelectionHandle {
    const editor = useSelectionEditor(contextId, defaultMode);
    const [saving, setSaving] = useState<boolean>(false);
    /** Whether a save is running, also for calls before the next render. */
    const savingReference = useRef<boolean>(false);

    const save = async (): Promise<boolean> => {
        const submitted = editor.getDraft();
        editor.setError(null);
        setSaving(true);
        savingReference.current = true;
        try {
            await saveSelection(contextId, [...submitted.selection].map(([id, mode]) => ({id, mode})));
            editor.commit(submitted);
            return true;
        } catch {
            editor.showError('selector_saveerror');
            // The data manager already holds the failed selection, so sync it with the server.
            // The edits are kept for a retry.
            loadSourceSelection(contextId, true).catch(() => undefined);
            return false;
        } finally {
            savingReference.current = false;
            setSaving(false);
        }
    };

    return {
        editor: {
            ...editor,
            refresh() {
                // A load finishing during the save would show the selection stored before.
                if (!savingReference.current) {
                    editor.refresh();
                }
            },
        },
        saving,
        save,
    };
}
