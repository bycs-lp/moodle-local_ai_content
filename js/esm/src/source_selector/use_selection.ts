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
 * @module     local_ai_content/source_selector/use_selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, useState} from 'react';
import type {ContextSourceSelection, SelectionMode, SourceOption} from '../api/types';
import {pluginString} from '../strings';
import {loadSourceSelection, saveSelection} from './data_manager';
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

    const showError = (identifier: string) => {
        pluginString(identifier).then(setError).catch(() => undefined);
    };

    /**
     * Load the sources and the selection of the context into the component state.
     *
     * @param reload Whether to bypass the cache of the data manager.
     */
    const loadSelection = (reload: boolean) => {
        setLoading(true);
        setError(null);

        loadSourceSelection(contextId, reload)
            .then(loaded => {
                const {externalSources: loadedExternalSources, selectedSources, ...loadedSources} = loaded;
                setSources(loadedSources);
                setExternalSources(loadedExternalSources);
                setSelection(new Map(selectedSources.map(source => [source.id, source.mode])));
                setLoading(false);
                return loaded;
            })
            .catch(() => {
                showError('selector_loaderror');
                setLoading(false);
            });
    };

    useEffect(() => {
        loadSelection(false);
    }, [contextId]);

    /**
     * Apply a new selection and persist it immediately.
     *
     * @param next The new selection.
     */
    const updateSelection = async (next: Selection) => {
        setSelection(next);
        setSaveSuccess(false);
        setError(null);
        setSaving(true);
        pendingSaves.current++;
        try {
            await saveSelection(contextId, [...next].map(([id, selectedMode]) => ({id, mode: selectedMode})));
            setSaveSuccess(true);
        } catch {
            showError('selector_saveerror');
            // Roll back to the selection actually stored on the server.
            try {
                const stored = await loadSourceSelection(contextId, true);
                setExternalSources(stored.externalSources);
                setSelection(new Map(stored.selectedSources.map(source => [source.id, source.mode])));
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
        const next = new Map(selection);
        if (next.has(source.id)) {
            next.delete(source.id);
        } else {
            next.set(source.id, chooseMode(source, defaultMode));
        }

        void updateSelection(next);
    };

    const toggleAll = (toggled: SourceOption[]) => {
        const next = new Map(selection);
        const allSelected = toggled.every(source => next.has(source.id));
        for (const source of toggled) {
            if (allSelected) {
                next.delete(source.id);
            } else if (!next.has(source.id)) {
                next.set(source.id, chooseMode(source, defaultMode));
            }
        }

        void updateSelection(next);
    };

    const changeMode = (source: SourceOption, newMode: SelectionMode) => {
        const next = new Map(selection);
        next.set(source.id, newMode);
        void updateSelection(next);
    };

    const removeExternal = (source: SourceOption) => {
        setExternalSources(previous => previous.filter(external => external.id !== source.id));
        const next = new Map(selection);
        next.delete(source.id);
        void updateSelection(next);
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

        const next = new Map(selection);
        for (const [id, stagedMode] of staged) {
            next.set(id, stagedMode);
        }

        void updateSelection(next);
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
