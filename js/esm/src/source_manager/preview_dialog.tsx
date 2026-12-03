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
 * Modal previewing the searchable text of a source page by page.
 *
 * @module     local_ai_content/source_manager/preview_dialog
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@moodlehq/design-system';
import {getIndexedChunks} from '../api/indexing';
import type {IndexState} from '../api/types';
import ContentPreview from '../content_preview';
import {COMPONENT, pluginString} from '../strings';
import {useModal} from '../use_modal';
import {errorMessage, isPreviewOutdated} from './helpers';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** The page shown in the preview modal. */
type PreviewState = {
    sourceId: number;
    page: number;
    /** The number of pages known so far, kept while another page is loaded. */
    pageCount: number;
    outdated: boolean;
    /** The text of the page, null while it is loaded. */
    content: string | null;
    error: string | null;
};

/**
 * Renders one page of the searchable text of a source with the buttons to page through it.
 */
function IndexedContentPreview({preview, onPage}: {preview: PreviewState; onPage: (page: number) => void}) {
    const {page, pageCount, content, error} = preview;
    return (
        <>
            {preview.outdated && (
                <div className='alert alert-warning'><MoodleString identifier='preview_outdated' component={COMPONENT} /></div>
            )}
            <ContentPreview content={content} error={error} />
            {pageCount > 1 && (
                <div className='d-flex align-items-center justify-content-between mt-2'>
                    <Button
                        variant='outline-secondary'
                        label={use(getString('previous', 'core'))}
                        disabled={page <= 1 || content === null}
                        onClick={() => {
                            onPage(page - 1);
                        }}
                    />
                    <span className='small text-muted'>
                        <MoodleString identifier='preview_page' component={COMPONENT} params={{page, pages: pageCount}} />
                    </span>
                    <Button
                        variant='outline-secondary'
                        label={use(getString('next', 'core'))}
                        disabled={page >= pageCount || content === null}
                        onClick={() => {
                            onPage(page + 1);
                        }}
                    />
                </div>
            )}
        </>
    );
}

/**
 * Manage the modal previewing the searchable text of a source.
 *
 * @param contextid The id of the course context.
 * @returns The callback opening the modal and its content.
 */
export function usePreviewDialog(contextid: number) {
    /** The page shown in the preview modal. */
    const [preview, setPreview] = useState<PreviewState | null>(null);
    const modal = useModal();
    /** Counts the requested pages, so a page loaded too late does not replace a page requested later. */
    const counterReference = useRef<number>(0);

    /**
     * Load a page of the searchable text of a source into the preview modal.
     *
     * @param sourceId The id of the module or document source.
     * @param page The page, starting at 1.
     */
    const loadPage = async (sourceId: number, page: number) => {
        counterReference.current++;
        const requestId = counterReference.current;
        setPreview(current => current && {
            ...current, page, content: null, error: null,
        });

        let update: Partial<PreviewState>;
        try {
            const {items, pagination} = await getIndexedChunks(contextid, sourceId, page);
            update = {
                content: items.map(item => item.content).join(''),
                pageCount: Math.max(1, Math.ceil(pagination.totalItems / pagination.pageSize)),
            };
        } catch (error_) {
            update = {error: await pluginString('preview_loaderror', errorMessage(error_))};
        }

        if (requestId === counterReference.current) {
            // A closed modal resets the preview to null, then the result is dropped.
            setPreview(current => current && {...current, ...update});
        }
    };

    /**
     * Open the modal previewing the searchable text of a source.
     *
     * @param name The name of the source.
     * @param sourceId The id of the module or document source.
     * @param state The indexing state of the source.
     */
    const open = async (name: string, sourceId: number, state: IndexState) => {
        setPreview({
            sourceId, page: 1, pageCount: 1, outdated: isPreviewOutdated(state), content: null, error: null,
        });
        void loadPage(sourceId, 1);
        await modal.open({
            title: await pluginString('preview_title', name),
            onHidden() {
                counterReference.current++;
                setPreview(null);
            },
        });
    };

    return {
        open(name: string, sourceId: number, state: IndexState) {
            void open(name, sourceId, state);
        },
        portal: preview !== null && modal.bodyRoot !== null && createPortal(
            <IndexedContentPreview
                preview={preview}
                onPage={page => {
                    void loadPage(preview.sourceId, page);
                }}
            />,
            modal.bodyRoot,
        ),
    };
}
