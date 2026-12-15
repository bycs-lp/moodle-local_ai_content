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
 * Jest tests for the reduced source view of users who may not change the selection.
 *
 * @module     local_ai_content/tests/SourceView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {act, fireEvent, render, screen} from '@testing-library/react';
import type {SourceOption} from '../src/api/types';
import {SourceView} from '../src/sourceSelector/SourceView';

// The design system is ESM-only and cannot be resolved by Jest.
jest.mock('@moodlehq/design-system', () => ({
    Button: () => null,
    Link: () => null,
}), {virtual: true});
// The preview button and the error are covered by their own modules.
jest.mock('../src/sourceSelector/useDocumentPreview', () => ({
    DocumentPreviewButton: ({name, onClick}: {name: string; onClick: () => void}) => (
        <button type='button' onClick={onClick}>{`preview ${name}`}</button>
    ),
}));
jest.mock('../src/sourceSelector/Common', () => ({
    SelectorError: ({error}: {error: string | null}) => error === null ? null : <div role='alert'>{error}</div>,
}));

/**
 * Create a source with the properties shown by the source view.
 *
 * @param overrides The properties differing from an activity source without description.
 * @returns The source.
 */
const source = (overrides: Partial<SourceOption>): SourceOption => ({
    id: 1,
    cmId: 10,
    name: 'Page',
    sourceType: 'module',
    typeName: 'Page',
    iconUrl: '/page.svg',
    origin: 'Course',
    modes: ['search', 'full'],
    contentLength: 100,
    description: '',
    url: null,
    sectionId: null,
    outdated: false,
    ...overrides,
});

/**
 * Render the source view and wait for its strings.
 *
 * @param sources The selected sources.
 * @param onPreviewDocument The callback opening the preview of a document.
 */
const renderView = async (sources: SourceOption[], onPreviewDocument: (source: SourceOption) => void = jest.fn()) => {
    await act(async () => {
        render(<SourceView sources={sources} error={null} onPreviewDocument={onPreviewDocument} />);
    });
};

describe('SourceView', () => {
    it('shows the sources with their description and links activities', async () => {
        await renderView([
            source({id: 1, name: 'Script', description: 'The script of the lesson', url: '/mod/page/view.php?id=10'}),
            source({id: 2, cmId: null, name: 'Rules', sourceType: 'document', iconUrl: '', description: 'Class rules'}),
        ]);

        expect(screen.getByRole('link', {name: 'Script'})).toHaveAttribute('href', '/mod/page/view.php?id=10');
        expect(screen.getByText('The script of the lesson')).toBeInTheDocument();
        expect(screen.getByText('Rules')).toBeInTheDocument();
        expect(screen.getByText('Class rules')).toBeInTheDocument();
        // Only the activity is linked, the document is previewed instead.
        expect(screen.getAllByRole('link')).toHaveLength(1);
    });

    it('offers the preview for documents only', async () => {
        const onPreviewDocument = jest.fn();
        const document = source({id: 2, cmId: null, name: 'Rules', sourceType: 'document', iconUrl: ''});
        await renderView([source({id: 1, name: 'Script'}), document], onPreviewDocument);

        expect(screen.queryByRole('button', {name: 'preview Script'})).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', {name: 'preview Rules'}));
        expect(onPreviewDocument).toHaveBeenCalledWith(document);
    });

    it('shows a notice if no source is selected', async () => {
        (globalThis as any).mockString('selector_readonly_none', 'local_ai_content', 'No content has been selected.');
        await renderView([]);

        expect(await screen.findByText('No content has been selected.')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });
});
