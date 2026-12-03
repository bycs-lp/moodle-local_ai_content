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
 * Small UI parts shared by the views of the source selector: string buttons, help, warnings and errors.
 *
 * @module     local_ai_content/source_selector/common
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Fragment, use} from 'react';
import {Button, type ButtonProps} from '@moodlehq/design-system';
import {COMPONENT, pluginString} from '../strings';
import {getSizeString, MODE_ICONS, MODES} from './helpers';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/**
 * Render a design system button labelled with a language string.
 *
 * @param props The string identifier, its component and the button props.
 * @returns Button UI.
 */
export function StringButton({identifier, component = COMPONENT, ...props}: Omit<ButtonProps, 'label'> & {
    identifier: string;
    component?: string;
}) {
    return <Button {...props} label={use(getString(identifier, component))} />;
}

/**
 * Render the error of the last failed request, nothing if there is none.
 *
 * @param props The error message, null for none.
 * @returns Error UI.
 */
export function SelectorError({error}: {error: string | null}) {
    return error !== null && <div className='text-danger small mt-2' role='alert'>{error}</div>;
}

/**
 * Render the warning about too long complete contents in total.
 *
 * @param props The total number of characters of the sources read fully.
 * @returns Warning UI.
 */
export function TotalWarning({length}: {length: number}) {
    const [sizeIdentifier, sizeParameter] = getSizeString(length);
    const size = use(pluginString(sizeIdentifier, sizeParameter));
    return (
        <div className='alert alert-warning small py-2' role='status'>
            <i className='icon fa fa-exclamation-triangle me-1' aria-hidden='true' />
            <MoodleString identifier='selector_totalwarning' component={COMPONENT} params={size} />
        </div>
    );
}

/**
 * Render the explanation of the selection modes.
 *
 * @returns Help UI.
 */
export function ModeHelp() {
    return (
        <details className='mb-3 border rounded p-2'>
            <summary className='fw-semibold'>
                <i className='icon fa fa-circle-question me-1' aria-hidden='true' />
                <MoodleString identifier='selector_help_heading' component={COMPONENT} />
            </summary>
            <dl className='mb-0 mt-2'>
                {MODES.map(mode => (
                    <Fragment key={mode}>
                        <dt>
                            <i className={`icon fa ${MODE_ICONS[mode]} me-1`} aria-hidden='true' />
                            <MoodleString identifier={`selector_mode_${mode}`} component={COMPONENT} />
                        </dt>
                        <dd className='mb-2'>
                            <MoodleString identifier={`selector_mode_${mode}_help`} component={COMPONENT} />
                        </dd>
                    </Fragment>
                ))}
            </dl>
            <div className='small text-muted'>
                <MoodleString identifier='selector_help_tip' component={COMPONENT} />
            </div>
        </details>
    );
}
