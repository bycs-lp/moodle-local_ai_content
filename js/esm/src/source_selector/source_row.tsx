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
 * Source rows of the source selector: checkbox, label, size, mode switch and actions of one source.
 *
 * @module     local_ai_content/source_selector/source_row
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Fragment, use} from 'react';
import {Badge, Button, Checkbox} from '@moodlehq/design-system';
import type {SelectionMode, SourceOption} from '../api/types';
import {SourceLabel} from '../source_ui';
import {COMPONENT, pluginString} from '../strings';
import {
    getSizeString,
    MODE_ICONS,
    MODES,
    type RowContext,
} from './helpers';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the badge marking a source whose content changed since it was indexed.
 *
 * @returns Badge UI.
 */
function OutdatedBadge() {
    return (
        <Badge
            variant='warning'
            label={use(pluginString('sourceoutdated'))}
            title={use(pluginString('sourceoutdated_desc'))}
            startIcon={<i className='icon fa fa-exclamation-triangle' aria-hidden='true' />}
        />
    );
}

/**
 * Render the switch deciding how a selected source is used.
 *
 * If the mode cannot be changed (read-only or only one mode supported by the source), the mode is only shown as badge
 * explaining why.
 *
 * @param props The source, its mode and the change callback.
 * @returns Switch UI.
 */
function ModeSwitch({source, mode, idPrefix, disabled, onChange}: {
    source: SourceOption;
    mode: SelectionMode;
    idPrefix: string;
    disabled: boolean;
    onChange: (mode: SelectionMode) => void;
}) {
    const unavailable = MODES.find(option => !source.modes.includes(option));
    if (disabled || unavailable !== undefined) {
        const help = unavailable === undefined ? `selector_mode_${mode}_help` : `selector_mode_${unavailable}_unavailable`;
        return (
            <Badge
                variant='secondary'
                subtle
                className='flex-shrink-0'
                label={use(pluginString(`selector_mode_${mode}`))}
                title={use(pluginString(help))}
                startIcon={<i className={`icon fa ${MODE_ICONS[mode]}`} aria-hidden='true' />}
            />
        );
    }

    return (
        <div
            className='btn-group btn-group-sm flex-shrink-0'
            role='radiogroup'
            aria-label={use(pluginString('selector_mode', source.name))}
        >
            {MODES.map(option => {
                const id = `${idPrefix}-mode-${option}`;
                return (
                    <Fragment key={option}>
                        <input
                            type='radio'
                            className='btn-check'
                            id={id}
                            name={`${idPrefix}-mode`}
                            checked={mode === option}
                            onChange={() => {
                                onChange(option);
                            }}
                        />
                        <label
                            className='btn btn-outline-primary text-nowrap'
                            htmlFor={id}
                            title={use(pluginString(`selector_mode_${option}_help`))}
                        >
                            <i className={`icon fa ${MODE_ICONS[option]} me-1`} aria-hidden='true' />
                            <MoodleString identifier={`selector_mode_${option}`} component={COMPONENT} />
                        </label>
                    </Fragment>
                );
            })}
        </div>
    );
}

/**
 * Render one source with its checkbox and, if selected, its mode switch.
 *
 * @param props The source and the row context.
 * @returns Row UI.
 */
export function SourceRow({source, context}: {source: SourceOption; context: RowContext}) {
    const {idPrefix, selection, readOnly, warnChars, onToggle, onModeChange, onRemove} = context;
    const id = `${idPrefix}-${source.id}`;
    const mode = selection.get(source.id);
    const [sizeIdentifier, sizeParameter] = getSizeString(source.contentLength);
    const sizeTitle = source.contentLength === null ? use(pluginString('selector_size_unknown_help')) : undefined;
    const tooLong = mode === 'full' && warnChars > 0 && source.contentLength !== null && source.contentLength > warnChars;

    return (
        <li className='d-flex flex-wrap align-items-center gap-2 py-2'>
            <Checkbox
                id={id}
                checked={mode !== undefined}
                onChange={() => {
                    onToggle(source);
                }}
                disabled={readOnly}
                hideLabel
                label={source.name}
            />
            <SourceLabel
                htmlFor={id}
                iconUrl={source.iconUrl}
                name={source.name}
                details={(
                    <>
                        {source.typeName}
                        {source.sourceType !== 'external' && (
                            <span title={sizeTitle}>
                                {' · '}
                                <MoodleString identifier={sizeIdentifier} component={COMPONENT} params={sizeParameter} />
                            </span>
                        )}
                    </>
                )}
            />
            {source.outdated && <OutdatedBadge />}
            {mode !== undefined && onModeChange && (
                <ModeSwitch
                    source={source}
                    mode={mode}
                    idPrefix={id}
                    disabled={readOnly}
                    onChange={newMode => {
                        onModeChange(source, newMode);
                    }}
                />
            )}
            {onRemove && !readOnly && (
                <Button
                    variant='ghost'
                    size='sm'
                    title={use(pluginString('selector_removesource', source.name))}
                    aria-label={use(pluginString('selector_removesource', source.name))}
                    startIcon={<i className='icon fa fa-unlink m-0' aria-hidden='true' />}
                    onClick={() => {
                        onRemove(source);
                    }}
                />
            )}
            {tooLong && (
                <div className='w-100 small text-warning-emphasis ps-4' role='status'>
                    <i className='icon fa fa-exclamation-triangle me-1' aria-hidden='true' />
                    <MoodleString identifier='selector_fullwarning' component={COMPONENT} />
                </div>
            )}
        </li>
    );
}
