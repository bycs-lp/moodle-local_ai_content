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
 * React hook editing the source selection of a context, independent of how the selection is saved.
 *
 * The editor loads the selectable sources and keeps the edited selection (the draft) and the baseline it is compared with.
 * It saves nothing: the variants of the selector decide when and how the selection is saved, e.g. via the REST API
 * ({@link module:local_ai_content/sourceSelector/useSavedSelection}) or as value of a form element
 * ({@link module:local_ai_content/SourceSelectorField}).
 *
 * @module     local_ai_content/sourceSelector/useSelectionEditor
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useCallback, useRef, useState} from 'react';
import type {SelectionMode, SourceOption} from '../api/types';
import {pluginString} from '../strings';
import {
    chooseMode,
    ownSources,
    type Selection,
    setSelected,
    toggleAllSelected,
} from './helpers';
import {
    type LoadedSources,
    type SelectableSources,
    type SelectionWithExternals,
    useSelectableSources,
} from './useSelectableSources';

/** The selectable sources of a context and the edited selection with the actions changing it. */
export type SelectionEditor = {
    /** The context whose sources are selected. */
    contextId: number;
    loading: boolean;
    sources: SelectableSources;
    /** The sources of other courses added to the edited selection. */
    externalSources: SourceOption[];
    /** All listed sources, own and external. */
    listedSources: SourceOption[];
    /** The edited selection. */
    selection: Selection;
    /** Whether the edited selection differs from the baseline, i.e. the stored or the initial selection. */
    changed: boolean;
    /** The error of the last failed request, null if none. */
    error: string | null;
    setError: (error: string | null) => void;
    /**
     * Report an error with a language string.
     *
     * @param identifier The string identifier of the error message.
     */
    showError: (identifier: string) => void;
    /**
     * Reload the sources in the background; sources may have finished indexing or been made available to AI meanwhile.
     * Changes of the selection are kept for the sources that can still be selected.
     */
    refresh: () => void;
    toggle: (source: SourceOption) => void;
    toggleAll: (sources: SourceOption[]) => void;
    /**
     * Return how a source is used when it is newly selected: the default mode of the selector, if the source supports it.
     *
     * @param source The newly selected source.
     * @returns The selection mode.
     */
    chooseMode: (source: SourceOption) => SelectionMode;
    changeMode: (source: SourceOption, mode: SelectionMode) => void;
    removeExternal: (source: SourceOption) => void;
    /**
     * Add the staged sources of another course to the external sources and to the selection.
     *
     * @param importable The sources of the other course.
     * @param staged The staged sources with their mode.
     */
    addExternal: (importable: SourceOption[], staged: Selection) => void;
    /** Return the edited selection with its external sources, also for changes made since the last render. */
    getDraft: () => SelectionWithExternals;
    /**
     * Make a selection the new baseline and the edited selection, e.g. after it has been saved.
     *
     * @param saved The selection.
     */
    commit: (saved: SelectionWithExternals) => void;
    /** Discard the changes of the edited selection. */
    reset: () => void;
};

/**
 * Check whether two selections contain the same sources with the same modes.
 *
 * @param first The edited selection.
 * @param second The selection to compare with, e.g. the stored one.
 * @returns Whether both selections are equal.
 */
const isSameSelection = (first: Selection, second: Selection): boolean =>
    first.size === second.size && [...first].every(([id, mode]) => second.get(id) === mode);

/**
 * Load the selectable sources of a context and edit their selection.
 *
 * @param contextId The context whose sources are selected, e.g. the context of a chat.
 * @param defaultMode How a newly selected source is used, if the source supports it.
 * @param initialSelection The selection to start with instead of the stored one, e.g. the value of a form element. Sources
 * which cannot be selected are dropped from it once the sources are loaded.
 * @returns The sources, the edited selection and the actions changing it.
 */
export function useSelectionEditor(
    contextId: number,
    defaultMode: SelectionMode,
    initialSelection?: Selection,
): SelectionEditor {
    const [externalSources, setExternalSources] = useState<SourceOption[]>([]);
    const [selection, setSelection] = useState<Selection>(initialSelection ?? new Map());
    const [error, setError] = useState<string | null>(null);
    /** The latest edited selection, so changes made before the next render build on each other. */
    const selectionReference = useRef<Selection>(selection);
    /** The latest edited external sources, for loads finishing after they changed. */
    const externalSourcesReference = useRef<SourceOption[]>(externalSources);
    /** The selection the edits are compared with and restored by reset(). */
    const baselineReference = useRef<SelectionWithExternals>({selection, externalSources});
    /**
     * Whether the baseline is the stored selection, i.e. no initial selection is given. Otherwise loading the sources only
     * drops what can no longer be selected from the edited selection.
     */
    const followsStoredReference = useRef<boolean>(initialSelection === undefined);
    /** Whether no sources have been loaded yet. */
    const firstLoadReference = useRef<boolean>(true);

    const showError = useCallback((identifier: string) => {
        pluginString(identifier).then(setError).catch(() => undefined);
    }, []);

    /**
     * Replace the edited selection and its external sources.
     *
     * @param next The new selection, the external sources are kept if not given.
     */
    const applyDraft = (next: Partial<SelectionWithExternals>) => {
        if (next.selection !== undefined) {
            selectionReference.current = next.selection;
            setSelection(next.selection);
        }

        if (next.externalSources !== undefined) {
            externalSourcesReference.current = next.externalSources;
            setExternalSources(next.externalSources);
        }
    };

    /**
     * Return the edited selection without the sources which can no longer be selected.
     *
     * @param loaded The loaded sources.
     * @param externals The external sources listed with the edited selection.
     * @returns The selectable part of the edited selection.
     */
    const keepSelectable = (loaded: LoadedSources, externals: SourceOption[]): Selection => {
        const selectableIds = new Set([...ownSources(loaded.sources), ...externals].map(source => source.id));
        return new Map([...selectionReference.current].filter(([id]) => selectableIds.has(id)));
    };

    /**
     * Apply loaded sources.
     *
     * With an initial selection, the edits are kept for the sources which can still be selected. Otherwise the stored
     * selection is the baseline and shown, unless the user has changed it and the sources were refreshed in the background.
     *
     * @param loaded The loaded sources and the stored selection.
     * @param background Whether the sources were refreshed in the background.
     */
    const applyLoaded = (loaded: LoadedSources, background: boolean) => {
        const firstLoad = firstLoadReference.current;
        firstLoadReference.current = false;

        if (!followsStoredReference.current) {
            // The external sources of the initial selection are listed with the stored selection, e.g. the initial
            // selection is the stored one or was submitted before.
            const externals = firstLoad ? loaded.externalSources : externalSourcesReference.current;
            const kept = keepSelectable(loaded, externals);
            if (firstLoad) {
                baselineReference.current = {selection: kept, externalSources: externals};
            }

            applyDraft({selection: kept, externalSources: externals});
            return;
        }

        const hasChanges = !isSameSelection(selectionReference.current, baselineReference.current.selection);
        const stored: SelectionWithExternals = {selection: loaded.selection, externalSources: loaded.externalSources};
        baselineReference.current = stored;
        if (background && hasChanges) {
            applyDraft({selection: keepSelectable(loaded, externalSourcesReference.current)});
            return;
        }

        applyDraft(stored);
    };

    const {loading, sources, refresh} = useSelectableSources(contextId, {
        onLoaded: applyLoaded,
        onError() {
            showError('selector_loaderror');
        },
    });

    /**
     * Change the edited selection.
     *
     * @param change Computes the new selection from the current one.
     */
    const updateSelection = (change: (current: Selection) => Selection) => {
        applyDraft({selection: change(selectionReference.current)});
        setError(null);
    };

    const modeOf = (source: SourceOption): SelectionMode => chooseMode(source, defaultMode);

    return {
        contextId,
        loading,
        sources,
        externalSources,
        listedSources: [...ownSources(sources), ...externalSources],
        selection,
        changed: !isSameSelection(selection, baselineReference.current.selection),
        error,
        setError,
        showError,
        refresh,
        toggle(source) {
            updateSelection(current => setSelected(current, [source], !current.has(source.id), modeOf));
        },
        toggleAll(toggled) {
            updateSelection(current => toggleAllSelected(current, toggled, modeOf));
        },
        chooseMode: modeOf,
        changeMode(source, newMode) {
            updateSelection(current => new Map(current).set(source.id, newMode));
        },
        removeExternal(source) {
            applyDraft({externalSources: externalSourcesReference.current.filter(external => external.id !== source.id)});
            updateSelection(current => setSelected(current, [source], false, modeOf));
        },
        addExternal(importable, staged) {
            const knownIds = new Set([...ownSources(sources), ...externalSourcesReference.current].map(source => source.id));
            const added = importable.filter(source => staged.has(source.id) && !knownIds.has(source.id));
            applyDraft({
                externalSources: [...externalSourcesReference.current, ...added].sort((a, b) => a.name.localeCompare(b.name)),
            });
            updateSelection(current => {
                const next = new Map(current);
                for (const [id, stagedMode] of staged) {
                    next.set(id, stagedMode);
                }

                return next;
            });
        },
        getDraft: () => ({selection: selectionReference.current, externalSources: externalSourcesReference.current}),
        commit(saved) {
            baselineReference.current = saved;
            applyDraft(saved);
        },
        reset() {
            applyDraft(baselineReference.current);
            setError(null);
        },
    };
}
