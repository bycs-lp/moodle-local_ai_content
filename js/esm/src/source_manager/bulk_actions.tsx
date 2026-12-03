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
 * Actions for the selected sources of the source management.
 *
 * @module     local_ai_content/source_manager/bulk_actions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use} from 'react';
import {Button} from '@moodlehq/design-system';
import {SelectedCount} from '../source_ui';
import {pluginString} from '../strings';

/**
 * Renders the actions for the selected sources with the number of selected sources. Every action only changes the
 * selected sources it applies to.
 */
export function BulkActions({
    count, total, shareCount, stopSharingCount, indexCount, showIndex, disabled, onShare, onStopSharing,
    onIndex,
}: {
    count: number;
    total: number;
    shareCount: number;
    stopSharingCount: number;
    indexCount: number;
    /** Whether the action indexing the selected sources is offered at all. */
    showIndex: boolean;
    disabled: boolean;
    onShare: () => void;
    onStopSharing: () => void;
    onIndex: () => void;
}) {
    return (
        <div
            className='sticky-bottom bg-body d-flex flex-wrap align-items-center gap-2 mt-3 p-2 border rounded shadow-sm'
            role='region'
            aria-label={use(pluginString('bulk_selectedcount', count))}
        >
            <Button
                variant='outline-secondary'
                label={use(pluginString('bulk_share'))}
                disabled={disabled || shareCount === 0}
                onClick={onShare}
            />
            <Button
                variant='outline-secondary'
                label={use(pluginString('bulk_stopsharing'))}
                disabled={disabled || stopSharingCount === 0}
                onClick={onStopSharing}
            />
            {showIndex && (
                <Button
                    variant='outline-secondary'
                    label={use(pluginString('bulk_index'))}
                    disabled={disabled || indexCount === 0}
                    onClick={onIndex}
                />
            )}
            <span className='ms-auto'>
                <SelectedCount selected={count} total={total} />
            </span>
        </div>
    );
}
