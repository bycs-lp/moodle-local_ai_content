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
 * The source selector of a context embedded into a page, saving the selection via the REST API with its own buttons.
 *
 * Mount it with the renderer method source_selector_page() of local_ai_content. Forms use the form element
 * local_ai_content\form\source_selector_element instead.
 *
 * @module     local_ai_content/SourceSelectorPage
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {SelectionMode} from './api/types';
import {StringButton} from './sourceSelector/Common';
import {confirmUnsavedChanges} from './sourceSelector/confirmUnsavedChanges';
import {SaveActions} from './sourceSelector/SaveActions';
import {SelectorPanel} from './sourceSelector/SelectorPanel';
import {useBeforeUnloadWarning} from './sourceSelector/useBeforeUnloadWarning';
import {useSavedSelection} from './sourceSelector/useSavedSelection';
import {StringsProvider} from './strings';

/** Component props passed from PHP. */
type Props = {
    /** The Moodle context ID for which source selection is managed. */
    contextId: number;
    /** How a newly selected source is used, if the source supports it. */
    defaultMode?: SelectionMode;
};

/**
 * Source selector embedded into a page.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceSelectorPage(props: Props) {
    return (
        <StringsProvider>
            <PageSelector {...props} />
        </StringsProvider>
    );
}

/**
 * Render the selector once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function PageSelector({contextId, defaultMode = 'search'}: Props) {
    const {editor, saving, save} = useSavedSelection(contextId, defaultMode);
    // There is no modal to close, so leaving the page is protected instead.
    useBeforeUnloadWarning(editor.changed);

    return (
        <div className='local_ai_content-source-selector-embedded border rounded'>
            <SelectorPanel
                editor={editor}
                locked={saving}
                actions={(
                    <SaveActions
                        saving={saving}
                        changed={editor.changed}
                        cancelButton={(
                            <StringButton
                                variant='secondary'
                                identifier='selector_discard'
                                disabled={saving || !editor.changed}
                                onClick={() => {
                                    void confirmUnsavedChanges({canSave: false}).then(decision => {
                                        if (decision === 'discard') {
                                            editor.reset();
                                        }

                                        return decision;
                                    });
                                }}
                            />
                        )}
                        onSave={() => {
                            void save();
                        }}
                    />
                )}
            />
        </div>
    );
}
