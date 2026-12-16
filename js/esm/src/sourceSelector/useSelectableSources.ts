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
 * React hook loading the selectable sources of a context and the selection stored for it.
 *
 * @module     local_ai_content/sourceSelector/useSelectableSources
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
import type {ContextSourceSelection, SourceOption} from '../api/types';
import {loadSourceSelection} from './dataManager';
import type {Selection} from './helpers';

/** The selectable sources of the context and the settings of the selection, without the selection itself. */
export type SelectableSources = Omit<ContextSourceSelection, 'externalSources' | 'selectedSources'>;

/** A selection with the sources of other courses it contains. */
export type SelectionWithExternals = {
    selection: Selection;
    externalSources: SourceOption[];
};

/** The sources of a context and its selection as loaded from the server. */
export type LoadedSources = SelectionWithExternals & {
    sources: SelectableSources;
};

/** The sources shown until they are loaded, or if loading them failed. */
export const NO_SOURCES: SelectableSources = {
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

/** Callbacks of {@link useSelectableSources}. */
export type SelectableSourcesCallbacks = {
    /**
     * Called with every load result.
     *
     * @param loaded The loaded sources and stored selection.
     * @param background Whether it is a refresh in the background, which keeps the edits of the user.
     */
    onLoaded: (loaded: LoadedSources, background: boolean) => void;
    /** Called if loading fails. */
    onError: () => void;
};

/** The loading state of the selectable sources. */
export type SelectableSourcesHandle = {
    loading: boolean;
    /** The selectable sources, {@link NO_SOURCES} until they are loaded. */
    sources: SelectableSources;
    /** Reload the sources in the background, e.g. after sources finished indexing or were made available to AI. */
    refresh: () => void;
};

/**
 * Convert the loaded source selection of a context.
 *
 * @param loaded The source selection as returned by the REST API.
 * @returns The sources and the stored selection.
 */
const toLoadedSources = (loaded: ContextSourceSelection): LoadedSources => {
    const {externalSources, selectedSources, ...sources} = loaded;
    return {
        sources,
        selection: new Map(selectedSources.map(source => [source.id, source.mode])),
        externalSources,
    };
};

/**
 * Load the selectable sources of a context and the selection stored for it, bypassing the cache once on mount, as sources
 * may have finished indexing since the page was loaded.
 *
 * @param contextId The context whose sources are selected.
 * @param callbacks Receive the load results; the latest callbacks are called.
 * @returns The loading state and the loaded sources.
 */
export function useSelectableSources(contextId: number, callbacks: SelectableSourcesCallbacks): SelectableSourcesHandle {
    const [sources, setSources] = useState<SelectableSources>(NO_SOURCES);
    const [loading, setLoading] = useState<boolean>(true);
    const callbacksReference = useRef<SelectableSourcesCallbacks>(callbacks);
    callbacksReference.current = callbacks;
    /** Counts the loads, so a load finishing late does not replace the result of a later one. */
    const loadCounterReference = useRef<number>(0);

    const load = useCallback((background: boolean) => {
        const loadNumber = ++loadCounterReference.current;
        if (!background) {
            setLoading(true);
        }

        loadSourceSelection(contextId, true)
            .then(result => {
                if (loadNumber === loadCounterReference.current) {
                    const loaded = toLoadedSources(result);
                    setSources(loaded.sources);
                    callbacksReference.current.onLoaded(loaded, background);
                    setLoading(false);
                }

                return result;
            })
            .catch(() => {
                if (loadNumber !== loadCounterReference.current) {
                    return;
                }

                callbacksReference.current.onError();
                setLoading(false);
            });
    }, [contextId]);

    useEffect(() => {
        load(false);
    }, [load]);

    return {
        loading,
        sources,
        refresh() {
            load(true);
        },
    };
}
