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
 * Table of the course or global documents in the source management.
 *
 * @module     local_ai_content/sourceManager/DocumentGroup
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use} from 'react';
import {Link} from '@moodlehq/design-system';
import type {DocumentSource} from '../api/types';
import {SourceLabel} from '../SourceUi';
import {COMPONENT, pluginString} from '../strings';
import {
    CreateDocumentButton,
    DocumentActionButton,
    PreviewButton,
    RowCheckbox,
    SelectAllCheckbox,
    SourceGroupCard,
    TableHeader,
} from './Controls';
import {
    ID_PREFIX,
    type RowActions,
    type Scope,
    TABLE_CLASSES,
} from './helpers';
import {SharingCells} from './SharingStatus';
import MoodleString from '@moodle/lms/core/String';

/**
 * Renders the download link of the file of a document created from a file.
 */
function DocumentFileLink({name, url}: {name: string; url: string}) {
    return (
        <div className='small'>
            <Link
                href={url}
                label={name}
                aria-label={use(pluginString('manager_documentfile_download', name))}
                startIcon={<i className='icon fa fa-download' aria-hidden='true' />}
            />
        </div>
    );
}

/**
 * Renders the row of one document.
 */
function DocumentRow({row, selected, actions, onSelect, onEdit, onDelete}: {
    row: DocumentSource;
    selected: boolean;
    actions: RowActions;
    onSelect: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const checkboxId = `${ID_PREFIX}-document-select-${row.id}`;
    return (
        <tr>
            <td>
                {row.canEdit && (
                    <RowCheckbox
                        id={checkboxId}
                        name={row.name}
                        checked={selected}
                        disabled={actions.disabled}
                        onChange={onSelect}
                    />
                )}
            </td>
            <td>
                <SourceLabel
                    htmlFor={row.canEdit ? checkboxId : undefined}
                    iconUrl=''
                    name={row.name}
                    details={row.description}
                />
                {row.fileName !== null && row.fileUrl !== null && (
                    <DocumentFileLink name={row.fileName} url={row.fileUrl} />
                )}
            </td>
            <SharingCells
                id={`${ID_PREFIX}-document-enabled-${row.id}`}
                name={row.name}
                enabled={row.enabled}
                state={row.indexState}
                indexingAvailable={actions.indexingAvailable}
                disabled={actions.disabled || !row.canEdit}
                onToggle={() => {
                    actions.onShare([], [row.id], !row.enabled);
                }}
                onIndex={() => {
                    actions.onIndex([row.id]);
                }}
            />
            <td>
                <div className='d-flex flex-wrap gap-1'>
                    <PreviewButton
                        name={row.name}
                        state={row.indexState}
                        onClick={() => {
                            actions.onPreview(row.name, row.id, row.indexState);
                        }}
                    />
                    {row.canEdit && (
                        <>
                            <DocumentActionButton
                                labelIdentifier='manager_editsource'
                                icon='fa-pencil'
                                variant='outline-secondary'
                                name={row.name}
                                disabled={actions.disabled}
                                onClick={onEdit}
                            />
                            <DocumentActionButton
                                labelIdentifier='manager_deletesource'
                                icon='fa-trash'
                                variant='outline-danger'
                                name={row.name}
                                disabled={actions.disabled}
                                onClick={onDelete}
                            />
                        </>
                    )}
                </div>
            </td>
        </tr>
    );
}

/**
 * Renders the documents of one scope with the button creating a document if allowed.
 */
export function DocumentGroup({
    scope, titleIdentifier, hintIdentifier, emptyIdentifier, rows, canCreate, selected, actions, onSelect, onCreate,
    onEdit, onDelete,
}: {
    scope: Scope;
    titleIdentifier: string;
    hintIdentifier: string;
    emptyIdentifier: string;
    rows: DocumentSource[];
    canCreate: boolean;
    /** The ids of the selected documents. */
    selected: Set<number>;
    actions: RowActions;
    onSelect: (ids: number[], select: boolean) => void;
    onCreate: (scope: Scope) => void;
    onEdit: (document: DocumentSource, scope: Scope) => void;
    onDelete: (document: DocumentSource) => void;
}) {
    const editableIds = rows.filter(row => row.canEdit).map(row => row.id);
    return (
        <SourceGroupCard titleIdentifier={titleIdentifier}>
            <div className='d-flex align-items-center gap-2 mb-2'>
                <div className='small text-muted flex-grow-1'>
                    <MoodleString identifier={hintIdentifier} component={COMPONENT} />
                </div>
                {canCreate && (
                    <CreateDocumentButton
                        disabled={actions.disabled}
                        onClick={() => {
                            onCreate(scope);
                        }}
                    />
                )}
            </div>
            {rows.length === 0 && (
                <div className='text-muted small mb-2'><MoodleString identifier={emptyIdentifier} component={COMPONENT} /></div>
            )}
            {rows.length > 0 && (
                <div className='table-responsive'>
                    <table className={TABLE_CLASSES}>
                        <TableHeader
                            firstColumnIdentifier='manager_column_document'
                            checkbox={editableIds.length > 0 && (
                                <SelectAllCheckbox
                                    id={`${ID_PREFIX}-document-select-all-${scope}`}
                                    ids={editableIds}
                                    selected={selected}
                                    disabled={actions.disabled}
                                    onChange={onSelect}
                                />
                            )}
                        />
                        <tbody>
                            {rows.map(row => (
                                <DocumentRow
                                    key={row.id}
                                    row={row}
                                    selected={selected.has(row.id)}
                                    actions={actions}
                                    onSelect={() => {
                                        onSelect([row.id], !selected.has(row.id));
                                    }}
                                    onEdit={() => {
                                        onEdit(row, scope);
                                    }}
                                    onDelete={() => {
                                        onDelete(row);
                                    }}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </SourceGroupCard>
    );
}
