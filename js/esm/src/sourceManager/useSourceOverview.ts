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
 * @module     local_ai_content/sourceManager/useSourceOverview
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
import {loadToast} from '../coreModules';
import {escapeHtml} from '../html';
import {COMPONENT, pluginString} from '../strings';
import {errorMessage, isActive} from './helpers';
import Log from '@moodle/lms/core/log';
import Pending from '@moodle/lms/core/pending';

/** The options of a request changing sources. */
type ActionOptions = {
    /** The string reporting a failure, gets the error message as parameter. */
    errorIdentifier?: string;
    /** Whether a failure is reported in the error shown by the open document modal instead of a toast. */
    reportInDialog?: boolean;
};

/** The sources of the source management with the actions changing them. */
export type SourceOverviewHandle = {
    /** The listed sources, null while they are loaded. */
    payload: SourceOverview | null;
    /** Whether a request changing sources is running. */
    saving: boolean;
    /** The error of loading the sources or of the last failed request of the document modal, null if none. */
    error: string | null;
    setError: (error: string | null) => void;
    /** Replace the whole source list. */
    applyPayload: (data: SourceOverview) => void;
    /**
     * Run a request changing sources, blocking the UI meanwhile and reporting a failure.
     *
     * @param action The request, applying its result.
     * @param options How a failure is reported.
     * @returns Whether the request succeeded.
     */
    runAction: (action: () => Promise<void>, options?: ActionOptions) => Promise<boolean>;
    share: (cmIds: number[], documentIds: number[], enabled: boolean) => Promise<boolean>;
    index: (sourceIds: number[]) => Promise<boolean>;
};

/**
 * Report a failed request in a toast that stays until the user closes it.
 *
 * @param message The plain text error message.
 */
const showErrorToast = async (message: string): Promise<void> => {
    const pending = new Pending('local_ai_content/useSourceOverview:errortoast');
    try {
        const toast = await loadToast();
        // The message is rendered as HTML.
        await toast.add(escapeHtml(message), {type: 'danger', autohide: false, closeButton: true});
    } finally {
        pending.resolve();
    }
};

/**
 * Load the sources of a course and poll their index states while sources are being indexed.
 *
 * @param contextId The id of the course context.
 * @returns The sources and the actions changing them.
 */
export function useSourceOverview(contextId: number): SourceOverviewHandle {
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

    const runAction = async (
        action: () => Promise<void>,
        {errorIdentifier = 'manager_actionerror', reportInDialog = false}: ActionOptions = {},
    ): Promise<boolean> => {
        setSaving(true);
        setError(null);
        try {
            await action();
            return true;
        } catch (error_) {
            const message = await pluginString(errorIdentifier, errorMessage(error_));
            if (reportInDialog) {
                setError(message);
            } else {
                await showErrorToast(message);
            }

            return false;
        } finally {
            setSaving(false);
        }
    };

    const share = async (cmIds: number[], documentIds: number[], enabled: boolean): Promise<boolean> =>
        runAction(async () => {
            applyPayload(await setSharing(contextId, cmIds, documentIds, enabled));
        });

    const index = async (sourceIds: number[]): Promise<boolean> =>
        runAction(async () => {
            applyIndexStates(await indexSources(contextId, sourceIds));
        }, {errorIdentifier: 'manager_indexerror'});

    useEffect(() => {
        // A response arriving after unmounting or for a previous course is ignored.
        let cancelled = false;
        getSourceOverview(contextId)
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
    }, [contextId, applyPayload]);

    useEffect(() => {
        if (!hasActiveTasks) {
            return undefined;
        }

        // A poll arriving after the polling stopped is ignored.
        let cancelled = false;
        let running = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        // The next poll is scheduled once the previous one has finished, so polls never overlap. Polling pauses while the
        // tab is hidden and resumes with an immediate poll when it is shown again.
        const poll = () => {
            timer = undefined;
            if (document.hidden) {
                return;
            }

            running = true;
            getIndexStates(contextId)
                .then(states => {
                    if (!cancelled) {
                        applyIndexStates(states);
                    }
                })
                // A failed poll is repeated with the next interval.
                .catch(() => undefined)
                .finally(() => {
                    running = false;
                    if (!cancelled) {
                        timer = setTimeout(poll, pollIntervalMs);
                    }
                });
        };

        const resumeWhenShown = () => {
            if (!document.hidden && !running && timer === undefined) {
                poll();
            }
        };

        timer = setTimeout(poll, pollIntervalMs);
        document.addEventListener('visibilitychange', resumeWhenShown);

        return () => {
            cancelled = true;
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', resumeWhenShown);
        };
    }, [hasActiveTasks, contextId, pollIntervalMs, applyIndexStates]);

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
