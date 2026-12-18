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
 * Table of the course activities in the source management, grouped by course section.
 *
 * @module     local_ai_content/sourceManager/ModuleTable
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Fragment} from 'react';
import type {ModuleSource} from '../api/types';
import {SectionToggle, SourceLabel} from '../SourceUi';
import {COMPONENT} from '../strings';
import {
    PreviewButton,
    RowCheckbox,
    SelectAllCheckbox,
    SourceGroupCard,
    TableHeader,
} from './Controls';
import {
    ID_PREFIX,
    type RowActions,
    type SectionModules,
    TABLE_CLASSES,
    TABLE_CONTAINER_CLASSES,
} from './helpers';
import {SharingCells} from './SharingStatus';
import MoodleString from '@moodle/lms/core/String';

/**
 * Renders the row of one activity.
 */
function ModuleRow({row, selected, actions, onSelect}: {
    row: ModuleSource;
    selected: boolean;
    actions: RowActions;
    onSelect: () => void;
}) {
    const checkboxId = `${ID_PREFIX}-module-select-${row.cmId}`;
    return (
        <tr>
            <td>
                <RowCheckbox
                    id={checkboxId}
                    name={row.name}
                    checked={selected}
                    disabled={actions.disabled}
                    onChange={onSelect}
                />
            </td>
            <td>
                <SourceLabel
                    htmlFor={checkboxId}
                    iconUrl={row.iconUrl}
                    name={row.name}
                    details={row.modDisplayName}
                    url={row.url}
                />
            </td>
            <SharingCells
                id={`${ID_PREFIX}-module-enabled-${row.cmId}`}
                name={row.name}
                enabled={row.enabled}
                readable={row.readable}
                state={row.indexState}
                indexingAvailable={actions.indexingAvailable}
                disabled={actions.disabled}
                onToggle={() => {
                    actions.onShare([row.cmId], [], !row.enabled);
                }}
                onIndex={() => {
                    actions.onIndex([row.sourceId]);
                }}
            />
            <td>
                <PreviewButton
                    name={row.name}
                    state={row.indexState}
                    onClick={() => {
                        actions.onPreview(row.name, row.sourceId, row.indexState);
                    }}
                />
            </td>
        </tr>
    );
}

/**
 * Renders the course activities matching the filter, grouped by course section if the course format has sections.
 */
export function ModuleTable({
    modules, hasSections, visibleModules, visibleSections, expanded, selected, actions, onSelect, onToggleSection,
}: {
    /** All activities of the course. */
    modules: ModuleSource[];
    /** Whether the activities are grouped by course section. */
    hasSections: boolean;
    visibleModules: ModuleSource[];
    visibleSections: SectionModules[];
    /** The ids of the expanded course sections. */
    expanded: Set<number>;
    /** The ids of the selected course modules. */
    selected: Set<number>;
    actions: RowActions;
    onSelect: (cmIds: number[], select: boolean) => void;
    onToggleSection: (sectionId: number) => void;
}) {
    const renderRow = (row: ModuleSource) => (
        <ModuleRow
            key={row.cmId}
            row={row}
            selected={selected.has(row.cmId)}
            actions={actions}
            onSelect={() => {
                onSelect([row.cmId], !selected.has(row.cmId));
            }}
        />
    );

    return (
        <SourceGroupCard titleIdentifier='selector_courseactivities'>
            <div className='small text-muted mb-2'>
                <MoodleString identifier='manager_activitieshint' component={COMPONENT} />
            </div>
            <div className={TABLE_CONTAINER_CLASSES}>
                <table className={TABLE_CLASSES}>
                    <TableHeader
                        firstColumnIdentifier='manager_column_activity'
                        checkbox={(
                            <SelectAllCheckbox
                                id={`${ID_PREFIX}-module-select-all`}
                                ids={visibleModules.map(row => row.cmId)}
                                selected={selected}
                                disabled={actions.disabled}
                                onChange={onSelect}
                            />
                        )}
                    />
                    <tbody>
                        {!hasSections && visibleModules.map(row => renderRow(row))}
                        {visibleSections.map(({section, rows}) => {
                            const isExpanded = expanded.has(section.id);
                            return (
                                <Fragment key={section.id}>
                                    <tr className='border-top'>
                                        <td>
                                            <SelectAllCheckbox
                                                id={`${ID_PREFIX}-module-select-section-${section.id}`}
                                                ids={rows.map(row => row.cmId)}
                                                selected={selected}
                                                disabled={actions.disabled}
                                                label={section.name}
                                                onChange={onSelect}
                                            />
                                        </td>
                                        <td colSpan={5}>
                                            <SectionToggle
                                                name={section.name}
                                                expanded={isExpanded}
                                                onToggle={() => {
                                                    onToggleSection(section.id);
                                                }}
                                            />
                                        </td>
                                    </tr>
                                    {isExpanded && rows.map(row => renderRow(row))}
                                </Fragment>
                            );
                        })}
                        {modules.length === 0 && (
                            <tr>
                                <td colSpan={6} className='text-muted'>
                                    <MoodleString identifier='manager_noactivities' component={COMPONENT} />
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </SourceGroupCard>
    );
}
