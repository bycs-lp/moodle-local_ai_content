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
 * Buttons of the source selector variants saving the selection themselves (modal and page).
 *
 * @module     local_ai_content/sourceSelector/SaveActions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {ReactNode} from 'react';
import {COMPONENT} from '../strings';
import {StringButton} from './Common';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the button saving the selection, preceded by the button leaving or discarding the changes of the variant.
 *
 * @param props Whether a save is running, whether the selection has been changed, the callback saving and the button
 * next to the save button.
 * @returns Actions UI.
 */
export function SaveActions({saving, changed, onSave, cancelButton}: {
    saving: boolean;
    changed: boolean;
    onSave: () => void;
    cancelButton: ReactNode;
}) {
    return (
        <>
            {saving && (
                <span className='text-muted small me-auto' role='status'>
                    <MoodleString identifier='selector_saving' component={COMPONENT} />
                </span>
            )}
            {cancelButton}
            <StringButton
                variant='primary'
                identifier='savechanges'
                component='core'
                onClick={onSave}
                disabled={saving || !changed}
            />
        </>
    );
}
