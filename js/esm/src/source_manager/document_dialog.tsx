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
 * @module     local_ai_content/source_manager/document_dialog
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    type RefObject,
    useEffect,
    useRef,
    useState,
} from 'react';
import {createPortal} from 'react-dom';
import {
    createDocument,
    deleteDocument,
    getSourceOverview,
    updateDocument,
} from '../api/sources';
import type {DocumentFields, DocumentSource} from '../api/types';
import {escapeHtml} from '../modal';
import {pluginString} from '../strings';
import {useModal} from '../use_modal';
import type {Scope} from './helpers';
import type {SourceOverviewHandle} from './use_source_overview';
import {requireAsync} from '@moodle/lms/core/amd';
import Pending from '@moodle/lms/core/pending';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** The document edited in the document modal, without id while it is created. */
type DocumentDraft = DocumentFields & {
    id: number | null;
    scope: Scope;
};

/** The parts of the AMD module core/notification used here, see modal.ts for why AMD modules are typed locally. */
type NotificationModule = {
    deleteCancelPromise: (title: string, question: string, deleteLabel: string) => Promise<void>;
};

/**
 * Renders the fields of a document, shown in the document modal.
 */
function DocumentForm({draft, showValidation, error, nameReference, onChange}: {
    draft: DocumentDraft;
    showValidation: boolean;
    error: string | null;
    nameReference: RefObject<HTMLInputElement | null>;
    onChange: (draft: DocumentDraft) => void;
}) {
    const nameInvalid = showValidation && draft.name.trim() === '';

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
            {error !== null && <div className='alert alert-danger mb-0' role='alert'>{error}</div>}
        </>
    );
}

/**
 * Manage the modal creating or editing a document and the confirmation deleting one.
 *
 * Failures are reported in the error of the source overview; while the modal is open, it shows them.
 *
 * @param contextid The id of the course context.
 * @param overview The sources of the source management.
 * @returns The callbacks opening the modal or the confirmation, whether the modal is open and its content.
 */
export function useDocumentDialog(contextid: number, overview: SourceOverviewHandle) {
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

        const {id, scope, ...fields} = draft;
        const saved = await overview.runAction(async () => {
            if (id === null) {
                await createDocument(contextid, scope, fields);
            } else {
                await updateDocument(contextid, id, fields);
            }

            overview.applyPayload(await getSourceOverview(contextid));
        });
        if (saved) {
            await modal.close();
        }
    };

    useEffect(() => {
        saveReference.current = () => {
            void save();
        };
    });

    const confirmDelete = async (document: DocumentSource) => {
        const pending = new Pending('local_ai_content/document_dialog:confirmdelete');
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
            await deleteDocument(contextid, document.id);
            overview.applyPayload(await getSourceOverview(contextid));
        });
    };

    return {
        isOpen: modal.bodyRoot !== null,
        openCreate(scope: Scope) {
            void open({
                id: null, scope, name: '', description: '', content: '',
            });
        },
        openEdit({id, name, description, content}: DocumentSource, scope: Scope) {
            void open({
                id, scope, name, description, content,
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
            />,
            modal.bodyRoot,
        ),
    };
}
