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
 * Small controls of the source management: checkboxes, table and group headers, buttons.
 *
 * @module     local_ai_content/source_manager/controls
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {type ReactNode, use} from 'react';
import {Button, Checkbox} from '@moodlehq/design-system';
import type {IndexState} from '../api/types';
import {COMPONENT, pluginString} from '../strings';
import {countSelected, isSearchable} from './helpers';
import MoodleString from '@moodle/lms/core/String';

/**
 * Renders the checkbox selecting or deselecting all given rows, mixed if only some are selected.
 */
export function SelectAllCheckbox({id, ids, selected, disabled, label, onChange}: {
    id: string;
    ids: number[];
    selected: Set<number>;
    disabled: boolean;
    /** The name of the selected group, all rows of the table if not given. */
    label?: string;
    onChange: (ids: number[], select: boolean) => void;
}) {
    const count = countSelected(ids, selected);
    const labelText = use(label === undefined ? pluginString('selectall') : pluginString('selector_selectgroup', label));
    return (
        <Checkbox
            id={id}
            checked={count > 0 && count === ids.length}
            indeterminate={count > 0 && count < ids.length}
            disabled={disabled || ids.length === 0}
            onChange={() => {
                onChange(ids, count !== ids.length);
            }}
            hideLabel
            label={labelText}
        />
    );
}

/**
 * Renders the checkbox selecting one row.
 */
export function RowCheckbox({id, name, checked, disabled, onChange}: {
    id: string;
    name: string;
    checked: boolean;
    disabled: boolean;
    onChange: () => void;
}) {
    return (
        <Checkbox
            id={id}
            checked={checked}
            disabled={disabled}
            onChange={onChange}
            hideLabel
            label={use(pluginString('selectsource', name))}
        />
    );
}

/**
 * Renders the header cells of a source table.
 */
export function TableHeader({checkbox, firstColumnIdentifier, withActions}: {
    checkbox: ReactNode;
    firstColumnIdentifier: string;
    withActions: boolean;
}) {
    return (
        <thead>
            <tr className='border-bottom'>
                <th>{checkbox}</th>
                <th><MoodleString identifier={firstColumnIdentifier} component={COMPONENT} /></th>
                <th><MoodleString identifier='manager_column_shared' component={COMPONENT} /></th>
                <th><MoodleString identifier='status' /></th>
                <th><MoodleString identifier='manager_column_lastindexed' component={COMPONENT} /></th>
                {/* Without actions an empty column keeps the columns aligned with the other tables. */}
                {withActions ? <th><MoodleString identifier='actions' /></th> : <td />}
            </tr>
        </thead>
    );
}

/**
 * Renders the heading of a group of sources with optional actions.
 */
export function GroupHeader({titleIdentifier, children}: {
    titleIdentifier: string;
    children?: ReactNode;
}) {
    return (
        <div className='d-flex align-items-center gap-2 pb-1 mb-2 border-bottom'>
            <h5 className='mb-0 flex-grow-1'><MoodleString identifier={titleIdentifier} component={COMPONENT} /></h5>
            {children}
        </div>
    );
}

/**
 * Renders the button opening the modal to create a document.
 */
export function CreateDocumentButton({disabled, onClick}: {disabled: boolean; onClick: () => void}) {
    return (
        <Button
            variant='outline-secondary'
            disabled={disabled}
            onClick={onClick}
            startIcon={<i className='icon fa fa-plus' aria-hidden='true' />}
            label={use(pluginString('manager_createdocument'))}
        />
    );
}

/**
 * Renders an icon button acting on a document, labelled with the name of the document.
 */
export function DocumentActionButton({labelIdentifier, icon, variant, name, disabled, onClick}: {
    labelIdentifier: string;
    icon: string;
    variant: 'outline-secondary' | 'outline-danger';
    name: string;
    disabled: boolean;
    onClick: () => void;
}) {
    const label = use(pluginString(labelIdentifier, name));
    return (
        <Button
            variant={variant}
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            title={label}
            startIcon={<i className={`icon fa ${icon} m-0`} aria-hidden='true' />}
        />
    );
}

/**
 * Renders the button previewing the searchable text of a source, disabled while the source is not searchable.
 */
export function PreviewButton({name, state, onClick}: {name: string; state: IndexState; onClick: () => void}) {
    const label = use(pluginString('preview_show', name));
    const notSearchableLabel = use(pluginString('preview_notsearchable'));
    const searchable = isSearchable(state);
    return (
        <Button
            variant='outline-secondary'
            disabled={!searchable}
            onClick={onClick}
            aria-label={label}
            title={searchable ? label : notSearchableLabel}
            startIcon={<i className='icon fa fa-magnifying-glass m-0' aria-hidden='true' />}
        />
    );
}
