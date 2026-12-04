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
 * React hook loading the sources of the source management, polling their index states and changing them.
 *
 * @module     local_ai_content/source_manager/use_source_overview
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
import {getIndexStates, indexSources} from '../api/indexing';
import {getSourceOverview, setSharing} from '../api/sources';
import type {IndexState, SourceOverview} from '../api/types';
import {COMPONENT, pluginString} from '../strings';
import {errorMessage, isActive} from './helpers';
import Log from '@moodle/lms/core/log';

/** The sources of the source management with the actions changing them. */
export type SourceOverviewHandle = {
    /** The listed sources, null while they are loaded. */
    payload: SourceOverview | null;
    /** Whether a request changing sources is running. */
    saving: boolean;
    /** The error of the last failed request, null if none. */
    error: string | null;
    setError: (error: string | null) => void;
    /** Replace the whole source list. */
    applyPayload: (data: SourceOverview) => void;
    /**
     * Run a request changing sources, blocking the UI meanwhile and reporting a failure.
     *
     * @param action The request, applying its result.
     * @param errorIdentifier The string reporting a failure, gets the error message as parameter.
     * @returns Whether the request succeeded.
     */
    runAction: (action: () => Promise<void>, errorIdentifier?: string) => Promise<boolean>;
    share: (cmIds: number[], documentIds: number[], enabled: boolean) => Promise<boolean>;
    index: (sourceIds: number[]) => Promise<boolean>;
};

/**
 * Load the sources of a course and poll their index states while sources are being indexed.
 *
 * @param contextid The id of the course context.
 * @returns The sources and the actions changing them.
 */
export function useSourceOverview(contextid: number): SourceOverviewHandle {
    const [payload, setPayload] = useState<SourceOverview | null>(null);
    const [saving, setSaving] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const loggedDebugInfoReference = useRef<Record<number, string>>({});

    const hasActiveTasks = payload !== null && [
        ...payload.modules,
        ...payload.globalDocuments,
        ...payload.courseDocuments,
    ].some(row => isActive(row.indexState));
    // The interval only matters while tasks are active, which requires a loaded payload.
    const pollIntervalMs = payload === null ? 0 : payload.pollIntervalSeconds * 1000;

    /**
     * Send the technical failure details of the given states to the browser console.
     *
     * The backend only fills them while developer debugging is enabled.
     */
    const logDebugInfo = useCallback((states: IndexState[]) => {
        for (const state of states) {
            if (state.debugInfo === '' || loggedDebugInfoReference.current[state.sourceId] === state.debugInfo) {
                continue;
            }

            loggedDebugInfoReference.current[state.sourceId] = state.debugInfo;
            Log.debug(`Indexing failed for source ${state.sourceId}:\n${state.debugInfo}`, COMPONENT);
        }
    }, []);

    const applyPayload = useCallback((data: SourceOverview) => {
        logDebugInfo([
            ...data.modules,
            ...data.globalDocuments,
            ...data.courseDocuments,
        ].map(row => row.indexState));
        setPayload(data);
    }, [logDebugInfo]);

    /** Update the index states of the listed sources. */
    const applyIndexStates = useCallback((states: IndexState[]) => {
        logDebugInfo(states);
        const byId = new Map(states.map(state => [state.sourceId, state]));
        const merge = <T extends {indexState: IndexState}>(row: T, sourceId: number): T => {
            const state = byId.get(sourceId);
            return state ? {...row, indexState: state} : row;
        };

        setPayload(current => current && {
            ...current,
            modules: current.modules.map(row => merge(row, row.sourceId)),
            globalDocuments: current.globalDocuments.map(row => merge(row, row.id)),
            courseDocuments: current.courseDocuments.map(row => merge(row, row.id)),
        });
    }, [logDebugInfo]);

    const runAction = async (action: () => Promise<void>, errorIdentifier = 'manager_actionerror'): Promise<boolean> => {
        setSaving(true);
        setError(null);
        try {
            await action();
            return true;
        } catch (error_) {
            setError(await pluginString(errorIdentifier, errorMessage(error_)));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const share = async (cmIds: number[], documentIds: number[], enabled: boolean): Promise<boolean> =>
        runAction(async () => {
            applyPayload(await setSharing(contextid, cmIds, documentIds, enabled));
        });

    const index = async (sourceIds: number[]): Promise<boolean> =>
        runAction(async () => {
            applyIndexStates(await indexSources(contextid, sourceIds));
        }, 'manager_indexerror');

    useEffect(() => {
        // A response arriving after unmounting or for a previous course is ignored.
        let cancelled = false;
        getSourceOverview(contextid)
            .then(data => {
                if (cancelled) {
                    return;
                }

                applyPayload(data);
            })
            .catch(async (error_: unknown) => {
                const message = await pluginString('manager_loaderror', errorMessage(error_));
                if (cancelled) {
                    return;
                }

                setError(message);
            });

        return () => {
            cancelled = true;
        };
    }, [contextid, applyPayload]);

    useEffect(() => {
        if (!hasActiveTasks) {
            return undefined;
        }

        // A poll arriving after the polling stopped is ignored.
        let cancelled = false;
        const timer = setInterval(() => {
            getIndexStates(contextid)
                .then(states => {
                    if (cancelled) {
                        return;
                    }

                    applyIndexStates(states);
                })
                // A failed poll is repeated with the next interval.
                .catch(() => undefined);
        }, pollIntervalMs);

        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [hasActiveTasks, contextid, pollIntervalMs, applyIndexStates]);

    return {
        payload,
        saving,
        error,
        setError,
        applyPayload,
        runAction,
        share,
        index,
    };
}
