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
 * React hook loading the selectable sources of a context and saving their selection on every change.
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
import {chooseMode, type Selection} from './helpers';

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
};

/** The selectable sources and the selection of a context with the actions changing the selection. */
export type SelectionHandle = {
    loading: boolean;
    sources: SelectableSources;
    /** The sources of other courses added to the selection. */
    externalSources: SourceOption[];
    /** All listed sources, own and external. */
    listedSources: SourceOption[];
    selection: Selection;
    /** Whether a save is running. */
    saving: boolean;
    /** Whether the last save succeeded. */
    saveSuccess: boolean;
    /** The error of the last failed request, null if none. */
    error: string | null;
    setError: (error: string | null) => void;
    /**
     * Report an error with a language string.
     *
     * @param identifier The string identifier of the error message.
     */
    showError: (identifier: string) => void;
    /** Reload the sources, unless a save is still running; sources may have finished indexing meanwhile. */
    refresh: () => void;
    toggle: (source: SourceOption) => void;
    toggleAll: (sources: SourceOption[]) => void;
    changeMode: (source: SourceOption, mode: SelectionMode) => void;
    removeExternal: (source: SourceOption) => void;
    /**
     * Add the staged sources of another course to the external sources and to the selection.
     *
     * @param importable The sources of the other course.
     * @param staged The staged sources with their mode.
     */
    addExternal: (importable: SourceOption[], staged: Selection) => void;
};

/**
 * Load the selectable sources and the selection of a context; every change of the selection is saved immediately.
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
    const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const pendingSaves = useRef<number>(0);
    /** The latest selection, so changes made before the next render build on each other. */
    const selectionReference = useRef<Selection>(selection);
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

    /**
     * Apply the sources and the selection of a context loaded from the server.
     *
     * @param loaded The loaded source selection.
     */
    const applyLoaded = useCallback((loaded: ContextSourceSelection) => {
        const {externalSources: loadedExternalSources, selectedSources, ...loadedSources} = loaded;
        setSources(loadedSources);
        setExternalSources(loadedExternalSources);
        const loadedSelection = new Map(selectedSources.map(source => [source.id, source.mode]));
        selectionReference.current = loadedSelection;
        setSelection(loadedSelection);
    }, []);

    /**
     * Load the sources and the selection of the context into the component state.
     *
     * @param reload Whether to bypass the cache of the data manager.
     */
    const loadSelection = useCallback((reload: boolean) => {
        loadCounterReference.current++;
        const load = loadCounterReference.current;
        setLoading(true);
        setError(null);

        loadSourceSelection(contextId, reload)
            .then(loaded => {
                if (load === loadCounterReference.current) {
                    applyLoaded(loaded);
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
        loadSelection(false);
    }, [loadSelection]);

    /**
     * Change the selection and persist it immediately.
     *
     * @param change Computes the new selection from the current one.
     */
    const updateSelection = async (change: (current: Selection) => Selection) => {
        const next = change(selectionReference.current);
        applySelection(next);
        setSaveSuccess(false);
        setError(null);
        setSaving(true);
        pendingSaves.current++;
        try {
            await saveSelection(contextId, [...next].map(([id, selectedMode]) => ({id, mode: selectedMode})));
            setSaveSuccess(true);
        } catch {
            showError('selector_saveerror');
            // Roll back to the sources and the selection actually stored on the server.
            try {
                applyLoaded(await loadSourceSelection(contextId, true));
            } catch {
                // Keep the error message, the selection is reloaded the next time the selector is opened.
            }
        } finally {
            pendingSaves.current--;
            if (pendingSaves.current === 0) {
                setSaving(false);
            }
        }
    };

    const toggle = (source: SourceOption) => {
        void updateSelection(current => {
            const next = new Map(current);
            if (next.has(source.id)) {
                next.delete(source.id);
            } else {
                next.set(source.id, chooseMode(source, defaultMode));
            }

            return next;
        });
    };

    const toggleAll = (toggled: SourceOption[]) => {
        void updateSelection(current => {
            const next = new Map(current);
            const allSelected = toggled.every(source => next.has(source.id));
            for (const source of toggled) {
                if (allSelected) {
                    next.delete(source.id);
                } else if (!next.has(source.id)) {
                    next.set(source.id, chooseMode(source, defaultMode));
                }
            }

            return next;
        });
    };

    const changeMode = (source: SourceOption, newMode: SelectionMode) => {
        void updateSelection(current => new Map(current).set(source.id, newMode));
    };

    const removeExternal = (source: SourceOption) => {
        setExternalSources(previous => previous.filter(external => external.id !== source.id));
        void updateSelection(current => {
            const next = new Map(current);
            next.delete(source.id);
            return next;
        });
    };

    const addExternal = (importable: SourceOption[], staged: Selection) => {
        const {globalDocuments, courseActivities, courseDocuments} = sources;
        const localIds = new Set([...globalDocuments, ...courseActivities, ...courseDocuments].map(source => source.id));

        setExternalSources(previous => {
            const existingIds = new Set(previous.map(source => source.id));
            const added = importable.filter(source => staged.has(source.id)
                && !existingIds.has(source.id) && !localIds.has(source.id));
            return [...previous, ...added].sort((a, b) => a.name.localeCompare(b.name));
        });

        void updateSelection(current => {
            const next = new Map(current);
            for (const [id, stagedMode] of staged) {
                next.set(id, stagedMode);
            }

            return next;
        });
    };

    return {
        loading,
        sources,
        externalSources,
        listedSources: [...sources.globalDocuments, ...sources.courseActivities, ...sources.courseDocuments, ...externalSources],
        selection,
        saving,
        saveSuccess,
        error,
        setError,
        showError,
        refresh() {
            if (pendingSaves.current === 0) {
                loadSelection(true);
            }
        },
        toggle,
        toggleAll,
        changeMode,
        removeExternal,
        addExternal,
    };
}
