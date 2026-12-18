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
 * Reduced view of the source selector for users who may not change the selection (e.g. students): only the sources the
 * AI uses with their description, for activities a link to the activity and for documents a preview.
 *
 * @module     local_ai_content/sourceSelector/SourceView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {SourceOption} from '../api/types';
import {SourceLabel} from '../SourceUi';
import {COMPONENT} from '../strings';
import {SelectorError} from './Common';
import {DocumentPreviewButton} from './useDocumentPreview';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the sources selected for the context.
 *
 * @param props The selected sources, the error of loading them (null if there is none) and the callback opening the
 * preview of a document.
 * @returns Source view UI.
 */
export function SourceView({sources, error, onPreviewDocument}: {
    sources: SourceOption[];
    error: string | null;
    onPreviewDocument: (source: SourceOption) => void;
}) {
    return (
        <div className='local_ai_content-source-view'>
            {sources.length === 0
                ? <p className='text-muted mb-0'><MoodleString identifier='selector_readonly_none' component={COMPONENT} /></p>
                : (
                    <ul className='list-unstyled mb-0'>
                        {sources.map(source => (
                            <li key={source.id} className='d-flex align-items-start gap-2 py-2 border-bottom'>
                                <SourceLabel
                                    iconUrl={source.iconUrl}
                                    name={source.name}
                                    details={source.description}
                                    url={source.url}
                                />
                                {source.sourceType === 'document' && (
                                    <DocumentPreviewButton
                                        name={source.name}
                                        onClick={() => {
                                            onPreviewDocument(source);
                                        }}
                                    />
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            <SelectorError error={error} />
        </div>
    );
}
