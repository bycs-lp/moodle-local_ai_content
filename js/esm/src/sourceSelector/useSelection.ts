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
 * React hook loading the selectable sources of a context and editing their selection until it is saved.
 *
 * @module     local_ai_content/sourceSelector/useSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';
import type {ContextSourceSelection, SelectionMode, SourceOption} from '../api/types';
import {pluginString} from '../strings';
import {loadSourceSelection, saveSelection} from './dataManager';
import {
    chooseMode,
    ownSources,
    type Selection,
    setSelected,
    toggleAllSelected,
} from './helpers';

/** The selectable sources of the context and the settings of the selection, without the changing parts. */
export type SelectableSources = Omit<ContextSourceSelection, 'externalSources' | 'selectedSources'>;

/** The sources shown until they are loaded, or if loading them failed. */
const NO_SOURCES: SelectableSources = {
    globalDocuments: [],
    courseActivities: [],
    courseDocuments: [],
    courseSections: [],
    canSelect: false,
    canUseGlobalSources: false,
    fullContentWarnChars: 0,
    fullContentTotalWarnChars: 0,
    canManageSources: false,
};

/** The selectable sources and the selection of a context with the actions changing the selection. */
export type SelectionHandle = {
    /** The context whose sources are selected. */
    contextId: number;
    loading: boolean;
    sources: SelectableSources;
    /** The sources of other courses added to the edited selection. */
    externalSources: SourceOption[];
    /** All listed sources, own and external. */
    listedSources: SourceOption[];
    /** The edited selection, stored only by {@link SelectionHandle.save}. */
    selection: Selection;
    /** Whether the edited selection differs from the stored one. */
    changed: boolean;
    /** Whether a save is running. */
    saving: boolean;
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
     * Reload the sources in the background, unless a save is still running; sources may have finished indexing or been
     * made available to AI meanwhile. Changes of the selection are kept for the sources that can still be selected.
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
    /**
     * Store the edited selection.
     *
     * @returns Whether the selection was stored.
     */
    save: () => Promise<boolean>;
    /** Discard the changes of the edited selection. */
    reset: () => void;
};

/** The selection and the external sources as stored on the server. */
type StoredSelection = {
    selection: Selection;
    externalSources: SourceOption[];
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
 * Load the selectable sources and the selection of a context; changes of the selection are stored by save().
 *
 * @param contextId The context whose sources are selected, e.g. the context of a chat.
 * @param defaultMode How a newly selected source is used, if the source supports it.
 * @returns The sources, the selection and the actions changing it.
 */
export function useSelection(contextId: number, defaultMode: SelectionMode): SelectionHandle {
    const [sources, setSources] = useState<SelectableSources>(NO_SOURCES);
    const [externalSources, setExternalSources] = useState<SourceOption[]>([]);
    const [selection, setSelection] = useState<Selection>(new Map());
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const savingReference = useRef<boolean>(false);
    /** The latest selection, so changes made before the next render build on each other. */
    const selectionReference = useRef<Selection>(selection);
    /**
     * The selection as stored on the server, restored when the changes are discarded. A reference, as the modal calls
     * reset() of the render it was opened in; every change of it comes with a change of the selection, which re-renders.
     */
    const storedReference = useRef<StoredSelection>({selection, externalSources});
    /** The latest edited external sources, for loads finishing after they changed. */
    const externalSourcesReference = useRef<SourceOption[]>(externalSources);
    /** Counts the loads, so a load finishing late does not replace the result of a later one. */
    const loadCounterReference = useRef<number>(0);

    const showError = useCallback((identifier: string) => {
        pluginString(identifier).then(setError).catch(() => undefined);
    }, []);

    /**
     * Replace the selection.
     *
     * @param next The new selection.
     */
    const applySelection = (next: Selection) => {
        selectionReference.current = next;
        setSelection(next);
    };

    useEffect(() => {
        externalSourcesReference.current = externalSources;
    }, [externalSources]);

    /**
     * Apply the sources and the selection of a context loaded from the server.
     *
     * @param loaded The loaded source selection.
     * @param keepChanges Whether to keep the changes of the edited selection.
     */
    const applyLoaded = useCallback((loaded: ContextSourceSelection, keepChanges: boolean) => {
        const {externalSources: loadedExternalSources, selectedSources, ...loadedSources} = loaded;
        const loadedSelection = new Map(selectedSources.map(source => [source.id, source.mode]));
        const edited = selectionReference.current;
        const hasChanges = !isSameSelection(edited, storedReference.current.selection);
        storedReference.current = {selection: loadedSelection, externalSources: loadedExternalSources};
        setSources(loadedSources);

        let nextSelection: Selection = loadedSelection;
        if (keepChanges && hasChanges) {
            // Sources no longer made available to AI cannot be selected any more, so they drop out of the edits.
            const selectableIds = new Set([...ownSources(loadedSources), ...externalSourcesReference.current]
                .map(source => source.id));
            nextSelection = new Map([...edited].filter(([id]) => selectableIds.has(id)));
        } else {
            setExternalSources(loadedExternalSources);
        }

        applySelection(nextSelection);
    }, []);

    /**
     * Load the sources and the selection of the context into the component state.
     *
     * @param reload Whether to bypass the cache of the data manager.
     * @param background Whether to load in the background, keeping the shown sources and the changes of the selection.
     */
    const loadSelection = useCallback((reload: boolean, background: boolean) => {
        loadCounterReference.current++;
        const load = loadCounterReference.current;
        if (!background) {
            setLoading(true);
            setError(null);
        }

        loadSourceSelection(contextId, reload)
            .then(loaded => {
                if (load === loadCounterReference.current) {
                    applyLoaded(loaded, background);
                    setLoading(false);
                }

                return loaded;
            })
            .catch(() => {
                if (load !== loadCounterReference.current) {
                    return;
                }

                showError('selector_loaderror');
                setLoading(false);
            });
    }, [contextId, applyLoaded, showError]);

    useEffect(() => {
        loadSelection(false, false);
    }, [loadSelection]);

    /**
     * Change the edited selection.
     *
     * @param change Computes the new selection from the current one.
     */
    const updateSelection = (change: (current: Selection) => Selection) => {
        applySelection(change(selectionReference.current));
        setError(null);
    };

    const save = async (): Promise<boolean> => {
        const submitted: StoredSelection = {
            selection: selectionReference.current,
            externalSources: externalSourcesReference.current,
        };
        setError(null);
        setSaving(true);
        savingReference.current = true;
        try {
            await saveSelection(contextId, [...submitted.selection].map(([id, selectedMode]) => ({id, mode: selectedMode})));
            storedReference.current = submitted;
            // The modal may have been closed meanwhile, which discarded the edits; editing is disabled while saving.
            applySelection(submitted.selection);
            setExternalSources(submitted.externalSources);
            return true;
        } catch {
            showError('selector_saveerror');
            // The data manager already holds the failed selection, so sync it with the server.
            // The edits are kept for a retry.
            loadSourceSelection(contextId, true).catch(() => undefined);
            return false;
        } finally {
            savingReference.current = false;
            setSaving(false);
        }
    };

    const reset = () => {
        applySelection(storedReference.current.selection);
        setExternalSources(storedReference.current.externalSources);
        setError(null);
    };

    /**
     * Return the mode a source is newly selected with.
     *
     * @param source The newly selected source.
     * @returns The default mode of the selector if the source supports it, otherwise its first mode.
     */
    const modeOf = (source: SourceOption): SelectionMode => chooseMode(source, defaultMode);

    const toggle = (source: SourceOption) => {
        updateSelection(current => setSelected(current, [source], !current.has(source.id), modeOf));
    };

    const toggleAll = (toggled: SourceOption[]) => {
        updateSelection(current => toggleAllSelected(current, toggled, modeOf));
    };

    const changeMode = (source: SourceOption, newMode: SelectionMode) => {
        updateSelection(current => new Map(current).set(source.id, newMode));
    };

    const removeExternal = (source: SourceOption) => {
        setExternalSources(previous => previous.filter(external => external.id !== source.id));
        updateSelection(current => setSelected(current, [source], false, modeOf));
    };

    const addExternal = (importable: SourceOption[], staged: Selection) => {
        const localIds = new Set(ownSources(sources).map(source => source.id));

        setExternalSources(previous => {
            const existingIds = new Set(previous.map(source => source.id));
            const added = importable.filter(source => staged.has(source.id)
                && !existingIds.has(source.id) && !localIds.has(source.id));
            return [...previous, ...added].sort((a, b) => a.name.localeCompare(b.name));
        });

        updateSelection(current => {
            const next = new Map(current);
            for (const [id, stagedMode] of staged) {
                next.set(id, stagedMode);
            }

            return next;
        });
    };

    return {
        contextId,
        loading,
        sources,
        externalSources,
        listedSources: [...ownSources(sources), ...externalSources],
        selection,
        changed: !isSameSelection(selection, storedReference.current.selection),
        saving,
        error,
        setError,
        showError,
        refresh() {
            if (!savingReference.current) {
                loadSelection(true, true);
            }
        },
        toggle,
        toggleAll,
        chooseMode: modeOf,
        changeMode,
        removeExternal,
        addExternal,
        save,
        reset,
    };
}
