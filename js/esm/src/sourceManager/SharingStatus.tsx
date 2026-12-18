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
 * Sharing switch and indexing status of a source in the source management.
 *
 * @module     local_ai_content/sourceManager/SharingStatus
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use} from 'react';
import {
    Badge,
    Button,
    ProgressBar,
    Switch,
} from '@moodlehq/design-system';
import type {IndexState} from '../api/types';
import {COMPONENT, pluginString} from '../strings';
import {canOfferIndexing, isActive} from './helpers';
import MoodleString from '@moodle/lms/core/String';

/** The badge colour of each indexing status; solid badges, the subtle ones are hardly visible on the white page. */
const STATUS_BADGE_VARIANTS: Record<IndexState['status'], 'secondary' | 'success' | 'danger' | 'warning' | 'info'> = {
    idle: 'secondary',
    queued: 'info',
    running: 'info',
    indexed: 'success',
    failed: 'danger',
    outdated: 'warning',
};

/**
 * Get the string identifier of the indexing action: retrying a failed and updating an outdated index of the own
 * embedding model, otherwise making the source searchable (for the current user as well).
 */
const indexLabelIdentifier = (state: IndexState): string => {
    if (!state.hasIndex || state.currentModel === null) {
        return 'makesearchable';
    }

    // The own embedding model has no index yet if the source is only indexed with other models.
    const ownStatus = state.models.find(model => model.model === state.currentModel)?.status;

    if (ownStatus === 'failed') {
        return 'indexretry';
    }

    if (ownStatus === 'outdated') {
        return 'indexupdate';
    }

    return 'indexwithmymodel';
};

/**
 * Renders the status of a shared source: the indexing state if it has an index, otherwise a hint that it can only be
 * read but not searched; with the action to index it with the embedding model of the current user if offered.
 */
export function SharingStatus({state, indexingAvailable, disabled, onIndex}: {
    state: IndexState;
    indexingAvailable: boolean;
    disabled: boolean;
    onIndex: () => void;
}) {
    const active = isActive(state);
    const indexLabel = use(pluginString(indexLabelIdentifier(state)));
    // Users only need to know whether the content is searchable; the embedding models only matter if the content is
    // not searchable with their own model yet.
    const otherModels = state.canIndexCurrentModel
        ? state.models.filter(model => model.status === 'indexed').map(model => model.model)
        : [];

    return (
        <>
            {state.hasIndex && (
                <>
                    <Badge variant={STATUS_BADGE_VARIANTS[state.status]} label={state.statusLabel} />
                    {active && (
                        <div className='mt-1'>
                            <ProgressBar
                                value={Math.max(2, state.percent)}
                                min={0}
                                max={100}
                                status='loading'
                                labelVariant='none'
                                title={state.message === '' ? state.statusLabel : state.message}
                                count={`${Math.round(state.percent)}%`}
                                animated
                            />
                        </div>
                    )}
                    {state.status === 'failed' && state.message !== '' && (
                        <div className='small text-danger mt-1'>{state.message}</div>
                    )}
                    {otherModels.length > 0 && (
                        <div className='small text-muted mt-1'>
                            <MoodleString
                                identifier='searchableforothermodels'
                                component={COMPONENT}
                                params={otherModels.join(', ')}
                            />
                        </div>
                    )}
                </>
            )}
            {!state.hasIndex && (
                <>
                    <Badge variant='secondary' label={use(pluginString('sharednotsearchable'))} />
                    <div className='small text-muted mt-1'>
                        <MoodleString identifier='sharednotsearchable_desc' component={COMPONENT} />
                    </div>
                </>
            )}
            {canOfferIndexing(state, indexingAvailable) && (
                <Button
                    // Outlined: a ghost button has the same grey background as the hovered table row.
                    variant='outline-secondary'
                    size='sm'
                    className='mt-1'
                    label={indexLabel}
                    disabled={disabled || active}
                    onClick={onIndex}
                />
            )}
        </>
    );
}

/**
 * Renders the cells shared by activity and document rows: the sharing switch, the status and the time of indexing.
 * A shared source whose content cannot be read anymore only gets the hint to stop sharing it, indexing would fail again.
 */
export function SharingCells({id, name, enabled, readable = true, state, indexingAvailable, disabled, onToggle, onIndex}: {
    id: string;
    name: string;
    enabled: boolean;
    readable?: boolean;
    state: IndexState;
    indexingAvailable: boolean;
    disabled: boolean;
    onToggle: () => void;
    onIndex: () => void;
}) {
    // The labels of the columns are shown next to the cells when the cells of a row are stacked, see styles.css.
    return (
        <>
            <td data-label={use(pluginString('manager_column_shared'))}>
                <Switch
                    id={id}
                    checked={enabled}
                    disabled={disabled}
                    onChange={onToggle}
                    hideLabel
                    label={use(pluginString('manager_sharesource', name))}
                />
            </td>
            <td>
                {enabled && !readable && (
                    <div className='small text-danger'>
                        <MoodleString identifier='manager_modulenotreadable' component={COMPONENT} />
                    </div>
                )}
                {enabled && readable && (
                    <SharingStatus state={state} indexingAvailable={indexingAvailable} disabled={disabled} onIndex={onIndex} />
                )}
            </td>
            {/* Sources with an index that has never been completed have no time of indexing. */}
            <td data-label={use(pluginString('manager_column_lastindexed'))}>
                {enabled && state.hasIndex && (state.lastIndexedLabel ?? '-')}
            </td>
        </>
    );
}
