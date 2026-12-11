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
 * Modal creating or editing a document source, and the confirmation deleting one.
 *
 * @module     local_ai_content/sourceManager/useDocumentDialog
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    type MouseEvent,
    type RefObject,
    use,
    useEffect,
    useRef,
    useState,
} from 'react';
import {createPortal} from 'react-dom';
import {Button, Link} from '@moodlehq/design-system';
import {
    createDocument,
    deleteDocument,
    getSourceOverview,
    updateDocument,
} from '../api/sources';
import type {
    DocumentFields,
    DocumentInput,
    DocumentSource,
    UploadedFile,
} from '../api/types';
import {escapeHtml} from '../modal';
import {COMPONENT, pluginString} from '../strings';
import {useModal} from '../useModal';
import {chooseDocumentFile} from './chooseDocumentFile';
import type {Scope} from './helpers';
import type {SourceOverviewHandle} from './useSourceOverview';
import {requireAsync} from '@moodle/lms/core/amd';
import Pending from '@moodle/lms/core/pending';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** The document edited in the document modal, without id while it is created. */
type DocumentDraft = DocumentFields & {
    id: number | null;
    scope: Scope;
    /** The current file of a document created from a file, null for a plain text document. */
    file: {name: string; url: string} | null;
    /** The file chosen in the modal, which replaces the content or the current file when saving. */
    upload: UploadedFile | null;
};

/** The parts of the AMD module core/notification used here, see modal.ts for why AMD modules are typed locally. */
type NotificationModule = {
    deleteCancelPromise: (title: string, question: string, deleteLabel: string) => Promise<void>;
};

/**
 * Build the fields sent to the REST API: the chosen file, otherwise the content of plain text documents.
 *
 * @param draft The edited document.
 * @returns The fields of the document.
 */
const toInput = ({name, description, content, file, upload}: DocumentDraft): DocumentInput => {
    if (upload !== null) {
        return {name, description, draftItemId: upload.draftItemId};
    }

    // The content of a document created from a file is extracted from the file.
    return file === null ? {name, description, content} : {name, description};
};

/**
 * Renders the file of a document: the current or chosen file with the action to choose another one, and the hints on
 * documents created from a file.
 */
function DocumentFile({draft, onChoose, onRemove}: {
    draft: DocumentDraft;
    onChoose: (trigger: HTMLElement) => void;
    onRemove: () => void;
}) {
    const hasFile = draft.file !== null || draft.upload !== null;
    return (
        <div className='mb-3'>
            <div className='form-label'><MoodleString identifier='documentfile' component={COMPONENT} /></div>
            <div className='d-flex flex-wrap align-items-center gap-2'>
                {draft.upload !== null && <span>{draft.upload.fileName}</span>}
                {draft.upload === null && draft.file !== null && (
                    <Link
                        href={draft.file.url}
                        label={draft.file.name}
                        aria-label={use(pluginString('manager_documentfile_download', draft.file.name))}
                        startIcon={<i className='icon fa fa-download' aria-hidden='true' />}
                    />
                )}
                <Button
                    variant='outline-secondary'
                    size='md'
                    label={use(pluginString(hasFile ? 'manager_documentfile_replace' : 'manager_documentfile_choose'))}
                    startIcon={<i className='icon fa fa-upload' aria-hidden='true' />}
                    onClick={(event: MouseEvent<HTMLButtonElement>) => {
                        onChoose(event.currentTarget);
                    }}
                />
                {draft.upload !== null && (
                    <Button
                        variant='ghost'
                        size='md'
                        label={use(pluginString('manager_documentfile_remove'))}
                        onClick={onRemove}
                    />
                )}
            </div>
            {hasFile && (
                <>
                    <div className='form-text'>
                        <MoodleString identifier='manager_documentfile_hint' component={COMPONENT} />
                    </div>
                    <div className='alert alert-warning mt-2 mb-0' role='note'>
                        <MoodleString identifier='manager_documentfile_visibility' component={COMPONENT} />
                    </div>
                </>
            )}
        </div>
    );
}

/**
 * Renders the fields of a document, shown in the document modal.
 */
function DocumentForm({draft, showValidation, error, nameReference, onChange, onChooseFile}: {
    draft: DocumentDraft;
    showValidation: boolean;
    error: string | null;
    nameReference: RefObject<HTMLInputElement | null>;
    onChange: (draft: DocumentDraft) => void;
    onChooseFile: (trigger: HTMLElement) => void;
}) {
    const nameInvalid = showValidation && draft.name.trim() === '';
    const hasFile = draft.file !== null || draft.upload !== null;

    return (
        <>
            <div className='mb-3'>
                <label className='form-label' htmlFor='local_ai_content-document-name'>
                    <MoodleString identifier='name' />
                </label>
                <input
                    ref={nameReference}
                    id='local_ai_content-document-name'
                    className={`form-control${nameInvalid ? ' is-invalid' : ''}`}
                    value={draft.name}
                    required
                    aria-invalid={nameInvalid}
                    aria-describedby={nameInvalid ? 'local_ai_content-document-name-feedback' : undefined}
                    onChange={event => {
                        onChange({...draft, name: event.target.value});
                    }}
                />
                {nameInvalid && (
                    <div id='local_ai_content-document-name-feedback' className='invalid-feedback'>
                        <MoodleString identifier='required' />
                    </div>
                )}
            </div>
            <div className='mb-3'>
                <label className='form-label' htmlFor='local_ai_content-document-description'>
                    <MoodleString identifier='description' />
                </label>
                <input
                    id='local_ai_content-document-description'
                    className='form-control'
                    value={draft.description}
                    onChange={event => {
                        onChange({...draft, description: event.target.value});
                    }}
                />
            </div>
            <DocumentFile
                draft={draft}
                onChoose={onChooseFile}
                onRemove={() => {
                    onChange({...draft, upload: null});
                }}
            />
            {!hasFile && (
                <div className='mb-3'>
                    <label className='form-label' htmlFor='local_ai_content-document-content'>
                        <MoodleString identifier='content' />
                    </label>
                    <textarea
                        id='local_ai_content-document-content'
                        className='form-control'
                        rows={10}
                        value={draft.content}
                        onChange={event => {
                            onChange({...draft, content: event.target.value});
                        }}
                    />
                </div>
            )}
            {error !== null && <div className='alert alert-danger mb-0' role='alert'>{error}</div>}
        </>
    );
}

/**
 * Manage the modal creating or editing a document and the confirmation deleting one.
 *
 * Failures of saving are shown in the modal, failures of deleting in a toast.
 *
 * @param contextId The id of the course context.
 * @param overview The sources of the source management.
 * @returns The callbacks opening the modal or the confirmation, whether the modal is open and its content.
 */
export function useDocumentDialog(contextId: number, overview: SourceOverviewHandle) {
    const [draft, setDraft] = useState<DocumentDraft | null>(null);
    const [showValidation, setShowValidation] = useState<boolean>(false);
    const modal = useModal();
    /** The save handler of the modal; the modal is created once, but the handler needs the current draft. */
    const saveReference = useRef<() => void>(() => undefined);
    const nameReference = useRef<HTMLInputElement>(null);

    const open = async (document: DocumentDraft) => {
        setDraft(document);
        setShowValidation(false);
        overview.setError(null);
        await modal.open({
            title: await pluginString(document.id === null ? 'manager_createdocument' : 'manager_editdocument'),
            saveLabel: await getString('savechanges', 'core'),
            onSave() {
                saveReference.current();
            },
            onHidden() {
                setDraft(null);
            },
        });
    };

    const save = async () => {
        if (draft === null || !modal.isOpen()) {
            return;
        }

        if (draft.name.trim() === '') {
            setShowValidation(true);
            nameReference.current?.focus();
            return;
        }

        const {id, scope} = draft;
        const fields = toInput(draft);
        const saved = await overview.runAction(async () => {
            if (id === null) {
                await createDocument(contextId, scope, fields);
            } else {
                await updateDocument(contextId, id, fields);
            }

            overview.applyPayload(await getSourceOverview(contextId));
        }, {reportInDialog: true});
        if (saved) {
            await modal.close();
        }
    };

    const chooseFile = (trigger: HTMLElement) => {
        void chooseDocumentFile(contextId, trigger, upload => {
            // The name of the file without extension is the default name of the document.
            setDraft(current => current && {
                ...current,
                upload,
                name: current.name.trim() === '' ? upload.fileName.replace(/\.[^.]*$/u, '') : current.name,
            });
        });
    };

    useEffect(() => {
        saveReference.current = () => {
            void save();
        };
    });

    const confirmDelete = async (document: DocumentSource) => {
        const pending = new Pending('local_ai_content/useDocumentDialog:confirmdelete');
        let confirmation: Promise<void>;
        try {
            const notification = await requireAsync<NotificationModule>('core/notification');
            confirmation = notification.deleteCancelPromise(
                await pluginString('manager_deletedocument'),
                // The question is rendered as HTML.
                escapeHtml(await pluginString('manager_deletedocument_confirm', document.name)),
                await getString('delete', 'core'),
            );
        } finally {
            // Only the preparation is pending, not the decision of the user.
            pending.resolve();
        }

        try {
            await confirmation;
        } catch {
            // Cancelled.
            return;
        }

        await overview.runAction(async () => {
            await deleteDocument(contextId, document.id);
            overview.applyPayload(await getSourceOverview(contextId));
        });
    };

    return {
        isOpen: modal.bodyRoot !== null,
        openCreate(scope: Scope) {
            void open({
                id: null, scope, name: '', description: '', content: '', file: null, upload: null,
            });
        },
        openEdit({id, name, description, content, fileName, fileUrl}: DocumentSource, scope: Scope) {
            void open({
                id,
                scope,
                name,
                description,
                content,
                file: fileName !== null && fileUrl !== null ? {name: fileName, url: fileUrl} : null,
                upload: null,
            });
        },
        confirmDelete(document: DocumentSource) {
            void confirmDelete(document);
        },
        portal: draft !== null && modal.bodyRoot !== null && createPortal(
            <DocumentForm
                draft={draft}
                showValidation={showValidation}
                error={overview.error}
                nameReference={nameReference}
                onChange={setDraft}
                onChooseFile={chooseFile}
            />,
            modal.bodyRoot,
        ),
    };
}
