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
 * Modal previewing a document of the source selector: its description, the download link of its file and its text.
 *
 * @module     local_ai_content/sourceSelector/useDocumentPreview
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@moodlehq/design-system';
import {getSelectableDocument} from '../api/selection';
import type {SelectableDocument} from '../api/types';
import ContentPreview from '../ContentPreview';
import {errorMessage} from '../sourceManager/helpers';
import {DocumentFileLink} from '../SourceUi';
import {pluginString} from '../strings';
import {useModal} from '../useModal';

/** The document shown in the preview modal. */
type PreviewState = {
    /** The document, null while it is loaded. */
    document: SelectableDocument | null;
    error: string | null;
};

/**
 * Render the description, the file and the text of a document.
 *
 * @param props The previewed document, null while it is loaded, and the error message if loading failed.
 * @returns Preview UI.
 */
function DocumentPreview({document, error}: PreviewState) {
    return (
        <>
            {document !== null && document.description !== '' && <p className='mb-2'>{document.description}</p>}
            {document?.fileName !== null && document?.fileName !== undefined && document.fileUrl !== null && (
                <div className='mb-2'><DocumentFileLink name={document.fileName} url={document.fileUrl} /></div>
            )}
            <ContentPreview content={document?.content ?? null} error={error} />
        </>
    );
}

/**
 * Render the button opening the preview of a document.
 *
 * @param props The name of the document and the callback opening the preview.
 * @returns Button UI.
 */
export function DocumentPreviewButton({name, onClick}: {name: string; onClick: () => void}) {
    const label = use(pluginString('preview_document_show', name));
    return (
        <Button
            variant='outline-secondary'
            className='flex-shrink-0'
            title={label}
            aria-label={label}
            startIcon={<i className='icon fa fa-magnifying-glass m-0' aria-hidden='true' />}
            onClick={onClick}
        />
    );
}

/**
 * Manage the modal previewing a document selectable in a context.
 *
 * @param contextId The context of the source selection.
 * @returns The callback opening the modal and its content.
 */
export function useDocumentPreview(contextId: number) {
    const [preview, setPreview] = useState<PreviewState | null>(null);
    const modal = useModal();
    /** Counts the opened previews, so a document loaded too late does not replace the one opened later. */
    const counterReference = useRef<number>(0);

    const open = async (sourceId: number, name: string) => {
        counterReference.current++;
        const requestId = counterReference.current;
        setPreview({document: null, error: null});
        void (async () => {
            let update: PreviewState;
            try {
                update = {document: await getSelectableDocument(contextId, sourceId), error: null};
            } catch (error_) {
                update = {document: null, error: await pluginString('preview_loaderror', errorMessage(error_))};
            }

            // A closed modal resets the preview to null, then the result is dropped.
            if (requestId === counterReference.current) {
                setPreview(current => current && update);
            }
        })();

        await modal.open({
            title: await pluginString('preview_document_title', name),
            onHidden() {
                counterReference.current++;
                setPreview(null);
            },
        });
    };

    return {
        open(sourceId: number, name: string) {
            void open(sourceId, name);
        },
        portal: preview !== null && modal.bodyRoot !== null && createPortal(<DocumentPreview {...preview} />, modal.bodyRoot),
    };
}
