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
 * Protection of the unsaved changes of a source selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useUnsavedChangesGuard
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {type RefObject, useEffect, useRef} from 'react';
import type {SelectionHandle} from './useSelection';

/**
 * Return whether the selector is shown: a page may hide it, e.g. a form shows it only for one of its modes, and then its
 * changes are not relevant.
 *
 * @param rootReference The element of the selector.
 * @returns Whether the selector is shown.
 */
const isShown = (rootReference: RefObject<HTMLElement | null>): boolean =>
    rootReference.current?.checkVisibility() ?? false;

/**
 * Protect the unsaved changes of a source selector embedded into a page, which cannot ask before it is closed.
 *
 * Leaving the page with unsaved changes makes the browser ask before.
 *
 * If saveOnSubmit is set and the selector is part of a form, submitting the form saves the changes first and submits the form
 * afterwards with the same submit button, e.g. the question generator generates with the changed selection. If saving fails,
 * the form is not submitted and the selector shows the error. The cancel button of Moodle forms submits without saving.
 * While the changes are being saved, further submits are ignored. Both only apply while the selector is shown.
 *
 * The submit is intercepted on the document in the capture phase, so the changes are saved before any other submit handler
 * of the form (e.g. its validation or the double submit protection of Moodle) runs; these run with the resubmit.
 *
 * @param rootReference The element of the selector, used to find the form it is part of.
 * @param state The selection state.
 * @param saveOnSubmit Whether submitting the form the selector is part of saves the changes.
 */
export function useUnsavedChangesGuard(
    rootReference: RefObject<HTMLElement | null>,
    state: SelectionHandle,
    saveOnSubmit: boolean,
): void {
    /** The selection state of the last render, as the listeners are only registered once. */
    const stateReference = useRef<SelectionHandle>(state);
    /**
     * Whether there are unsaved changes. Set to false as soon as the changes are saved, before the selector is rendered again,
     * so the resubmit does not make the browser ask before leaving the page.
     */
    const changedReference = useRef<boolean>(state.changed);
    /** Whether the next submit is the resubmit after saving, which is passed through. */
    const resubmittingReference = useRef<boolean>(false);
    /** Whether the changes are being saved for a submit. */
    const savingForSubmitReference = useRef<boolean>(false);

    useEffect(() => {
        stateReference.current = state;
        changedReference.current = state.changed;
    });

    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (changedReference.current && isShown(rootReference)) {
                event.preventDefault();
            }
        };

        window.addEventListener('beforeunload', warn);
        return () => {
            window.removeEventListener('beforeunload', warn);
        };
    }, [rootReference]);

    useEffect(() => {
        const form = rootReference.current?.closest('form');
        if (!saveOnSubmit || form === null || form === undefined) {
            return undefined;
        }

        const saveBeforeSubmit = (event: SubmitEvent) => {
            if (event.target !== form) {
                return;
            }

            if (resubmittingReference.current) {
                resubmittingReference.current = false;
                return;
            }

            // The cancel button of Moodle forms leaves the form, the browser asks before if there are unsaved changes.
            const {submitter} = event;
            if (submitter instanceof HTMLElement && submitter.dataset.cancel !== undefined) {
                return;
            }

            // A hidden selector is not part of what is submitted, e.g. a form shows it only for one of its modes.
            if (!isShown(rootReference)) {
                return;
            }

            const {current} = stateReference;
            if (!savingForSubmitReference.current && !current.saving && !current.changed) {
                return;
            }

            event.preventDefault();
            event.stopImmediatePropagation();
            // A save is running, e.g. after a double click; a save for a submit submits the form once it is finished.
            if (savingForSubmitReference.current || current.saving) {
                return;
            }

            savingForSubmitReference.current = true;
            void current.save().then(saved => {
                savingForSubmitReference.current = false;
                if (!saved) {
                    // The selector shows the error.
                    rootReference.current?.scrollIntoView({block: 'nearest'});
                    return saved;
                }

                changedReference.current = false;
                resubmittingReference.current = true;
                form.requestSubmit(submitter);
                return saved;
            });
        };

        document.addEventListener('submit', saveBeforeSubmit, {capture: true});
        return () => {
            document.removeEventListener('submit', saveBeforeSubmit, {capture: true});
        };
    }, [rootReference, saveOnSubmit]);
}
