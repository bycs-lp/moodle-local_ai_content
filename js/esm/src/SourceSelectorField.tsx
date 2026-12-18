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
 * The source selector of the form element local_ai_content\form\source_selector_element.
 *
 * The selector saves nothing: it writes the edited selection as JSON into the hidden input of the form element, the form
 * validates it and saves it when it is processed.
 *
 * @module     local_ai_content/SourceSelectorField
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useState} from 'react';
import type {SelectedSource, SelectionMode} from './api/types';
import {serializeSelection} from './sourceSelector/helpers';
import {SelectorPanel} from './sourceSelector/SelectorPanel';
import {useSelectionEditor} from './sourceSelector/useSelectionEditor';
import {StringsProvider} from './strings';

/** Component props passed from the form element. */
type Props = {
    /** The Moodle context ID for which source selection is managed. */
    contextId: number;
    /** How a newly selected source is used, if the source supports it. */
    defaultMode: SelectionMode;
    /** The id of the hidden input holding the selection. */
    inputId: string;
    /** The selection shown initially: the value of the form element. */
    initialSelection: SelectedSource[];
};

/**
 * Source selector of a form element.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceSelectorField(props: Props) {
    return (
        <StringsProvider>
            <FieldSelector {...props} />
        </StringsProvider>
    );
}

/**
 * Render the selector once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function FieldSelector({contextId, defaultMode, inputId, initialSelection}: Props) {
    // The initial selection is only read once, the editor keeps the edits.
    const [initial] = useState(() => new Map(initialSelection.map(source => [source.id, source.mode])));
    const editor = useSelectionEditor(contextId, defaultMode, initial);
    const {loading, selection} = editor;

    useEffect(() => {
        if (loading) {
            return;
        }

        // The input is rendered by the form element around the selector.
        const input = document.querySelector<HTMLInputElement>(`#${CSS.escape(inputId)}`)!;
        const value = serializeSelection(selection);
        if (input.value === value) {
            return;
        }

        input.value = value;
        // Lets the form notice the change, e.g. to ask before leaving the page with unsaved changes.
        input.dispatchEvent(new Event('change', {bubbles: true}));
    }, [inputId, loading, selection]);

    return (
        <div className='local_ai_content-source-selector-embedded border rounded'>
            <SelectorPanel editor={editor} />
        </div>
    );
}
