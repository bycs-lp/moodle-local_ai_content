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
 * React component selecting the sources of a context, embedded into the page instead of a modal.
 *
 * Like {@link module:local_ai_content/SourceSelector} it saves the selection of the context via the REST API, so other
 * plugins (e.g. a question generator) can embed it into their own pages.
 *
 * @module     local_ai_content/SourceSelectorInline
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useRef} from 'react';
import type {SelectionMode} from './api/types';
import {confirmUnsavedChanges} from './sourceSelector/confirmUnsavedChanges';
import {SelectorPanel} from './sourceSelector/SelectorPanel';
import {useSelection} from './sourceSelector/useSelection';
import {useUnsavedChangesGuard} from './sourceSelector/useUnsavedChangesGuard';
import {COMPONENT, StringsProvider} from './strings';

/** Component props passed from the Mustache template via data-react-props. */
type Props = {
    /** The Moodle context ID for which source selection is managed. */
    contextId: number;
    /** How a newly selected source is used, if the source supports it. */
    defaultMode?: SelectionMode;
    /**
     * Whether submitting the form the selector is part of does not save unsaved changes of the selection first, so they
     * are lost. By default they are saved, so the form is processed with the changed selection.
     */
    skipSaveOnSubmit?: boolean;
};

/**
 * Inline source selector component.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceSelectorInline(props: Props) {
    return (
        <StringsProvider>
            <SourceSelectorInlineContent {...props} />
        </StringsProvider>
    );
}

/**
 * Render the inline source selector once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function SourceSelectorInlineContent({contextId, defaultMode = 'search', skipSaveOnSubmit = false}: Props) {
    const state = useSelection(contextId, defaultMode);
    const rootReference = useRef<HTMLDivElement>(null);
    // There is no modal to close, so leaving the page and submitting a form are protected instead.
    useUnsavedChangesGuard(rootReference, state, !skipSaveOnSubmit);

    // Like in the modal, the frame keeps its height and the buttons stay visible below the scrolling sources.
    return (
        <div ref={rootReference} className='local_ai_content-source-selector-inline border rounded'>
            <SelectorPanel
                state={state}
                cancelAction={{
                    identifier: 'selector_discard',
                    component: COMPONENT,
                    requiresChanges: true,
                    onClick() {
                        void confirmUnsavedChanges({canSave: false}).then(decision => {
                            if (decision === 'discard') {
                                state.reset();
                            }

                            return decision;
                        });
                    },
                }}
            />
        </div>
    );
}
