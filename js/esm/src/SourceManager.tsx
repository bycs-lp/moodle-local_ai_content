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
 * Source management of a course: share activities and documents with AI and make them searchable.
 *
 * @module     local_ai_content/SourceManager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useId} from 'react';
import type {SourceOverview} from './api/types';
import {NoFilterMatch, SourceFilter} from './SourceUi';
import {COMPONENT, StringsProvider} from './strings';
import {BulkActions} from './sourceManager/BulkActions';
import {useDocumentDialog} from './sourceManager/useDocumentDialog';
import {DocumentGroup} from './sourceManager/DocumentGroup';
import {canOfferIndexing, type RowActions} from './sourceManager/helpers';
import {ModuleTable} from './sourceManager/ModuleTable';
import {usePreviewDialog} from './sourceManager/usePreviewDialog';
import {useOverviewFilter} from './sourceManager/useOverviewFilter';
import {useRowSelection} from './sourceManager/useRowSelection';
import {type SourceOverviewHandle, useSourceOverview} from './sourceManager/useSourceOverview';
import {useStatusAnnouncements} from './sourceManager/useStatusAnnouncements';
import MoodleString from '@moodle/lms/core/String';

type Props = {
    /** The context of the course whose sources are managed. */
    contextId: number;
    /**
     * Whether the source management is embedded into the source selector, which introduces it itself: only the notice
     * about personal data is shown, not the introduction of the page.
     */
    embedded?: boolean;
};

/**
 * Source management of a course.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceManager(props: Props) {
    return (
        <StringsProvider>
            <SourceManagerContent {...props} />
        </StringsProvider>
    );
}

/**
 * Render the source management once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function SourceManagerContent({contextId, embedded = false}: Props) {
    const overview = useSourceOverview(contextId);

    return (
        <>
            {!embedded && <p><MoodleString identifier='managesources_intro' component={COMPONENT} /></p>}
            {/* Shown on the page and inside the source selector, before anything can be made available to AI. */}
            <div className='alert alert-info' role='note'>
                <MoodleString identifier='managesources_personaldatainfo' component={COMPONENT} />
            </div>
            {overview.payload
                ? <SourceManagerPage contextId={contextId} overview={overview} payload={overview.payload} />
                : (overview.error === null
                    ? <div className='text-muted'><MoodleString identifier='loading' /></div>
                    : <div className='alert alert-danger' role='alert'>{overview.error}</div>)}
        </>
    );
}

/**
 * Render the loaded sources with their actions.
 *
 * @param props The id of the course context, the source overview and its loaded sources.
 * @returns The rendered page.
 */
function SourceManagerPage({contextId, overview, payload}: Props & {
    overview: SourceOverviewHandle;
    payload: SourceOverview;
}) {
    const {saving} = overview;
    const selection = useRowSelection(payload);
    const {sectionsWithModules, expanded, filtered, changeFilter, toggleSection} = useOverviewFilter(payload);
    const documentDialog = useDocumentDialog(contextId, overview);
    const previewDialog = usePreviewDialog(contextId);
    const statusAnnouncement = useStatusAnnouncements(payload);
    /** The id of the filter field, unique per source management on the page. */
    const filterId = useId();

    const {modules} = payload;
    const {editableDocuments, selectedRows, indexableSourceIds} = selection;

    const rowActions: RowActions = {
        disabled: saving,
        indexingAvailable: payload.indexingAvailable,
        onShare(cmIds, documentIds, enabled) {
            void overview.share(cmIds, documentIds, enabled);
        },
        onIndex(sourceIds) {
            void overview.index(sourceIds);
        },
        onPreview: previewDialog.open,
    };

    const bulkShare = async (enabled: boolean) => {
        const changed = await overview.share(
            selection.selectedModules.filter(row => row.enabled !== enabled).map(row => row.cmId),
            selection.selectedDocuments.filter(row => row.enabled !== enabled).map(row => row.id),
            enabled,
        );
        if (changed) {
            selection.clear();
        }
    };

    const bulkIndex = async () => {
        if (await overview.index(indexableSourceIds)) {
            selection.clear();
        }
    };

    const documentGroupProps = {
        selected: selection.selectedDocumentIds,
        actions: rowActions,
        onSelect: selection.selectDocuments,
        onCreate: documentDialog.openCreate,
        onEdit: documentDialog.openEdit,
        onDelete: documentDialog.confirmDelete,
    };

    return (
        <div className='local_ai_content-source-manager'>
            <div className='visually-hidden' role='status' aria-live='polite' aria-atomic='true'>{statusAnnouncement}</div>
            {payload.indexingUnavailableReason !== null && (
                <div className='alert alert-info' role='status'>
                    <MoodleString
                        identifier={payload.indexingUnavailableReason === 'novecstore'
                            ? 'indexingnotavailable_novecstore'
                            : 'searchnotavailable'}
                        component={COMPONENT}
                    />
                </div>
            )}

            <SourceFilter id={filterId} onChange={changeFilter} />
            {filtered.noMatch && <NoFilterMatch />}

            {filtered.showModules && (
                <ModuleTable
                    modules={modules}
                    hasSections={sectionsWithModules.length > 0}
                    visibleModules={filtered.visibleModules}
                    visibleSections={filtered.visibleSections}
                    expanded={expanded}
                    selected={selection.selectedCmIds}
                    actions={rowActions}
                    onSelect={selection.selectModules}
                    onToggleSection={toggleSection}
                />
            )}

            {filtered.showCourseDocuments && (
                <DocumentGroup
                    scope='course'
                    titleIdentifier='selector_coursedocuments'
                    hintIdentifier='manager_coursedocumentshint'
                    emptyIdentifier='selector_nocoursedocuments'
                    rows={filtered.visibleCourseDocuments}
                    canCreate
                    {...documentGroupProps}
                />
            )}
            {(payload.canUseGlobalSources || payload.canManageGlobalSources) && filtered.showGlobalDocuments && (
                <DocumentGroup
                    scope='global'
                    titleIdentifier='selector_globaldocuments'
                    hintIdentifier='manager_globaldocumentshint'
                    emptyIdentifier='selector_noglobaldocuments'
                    rows={filtered.visibleGlobalDocuments}
                    canCreate={payload.canManageGlobalSources}
                    {...documentGroupProps}
                />
            )}

            {selectedRows.length > 0 && (
                <BulkActions
                    count={selectedRows.length}
                    total={modules.length + editableDocuments.length}
                    shareCount={selectedRows.filter(row => !row.enabled).length}
                    stopSharingCount={selectedRows.filter(row => row.enabled).length}
                    indexCount={indexableSourceIds.length}
                    // Sharing makes sources searchable on its own, so indexing manually is only a fallback, e.g. for
                    // sources shared without vector store or indexed with another embedding model only. The action is
                    // therefore only shown if at least one source on the page offers it, not just the selected ones.
                    showIndex={[...modules, ...editableDocuments]
                        .some(row => row.enabled && canOfferIndexing(row.indexState, payload.indexingAvailable))}
                    disabled={saving}
                    onShare={() => {
                        void bulkShare(true);
                    }}
                    onStopSharing={() => {
                        void bulkShare(false);
                    }}
                    onIndex={() => {
                        void bulkIndex();
                    }}
                />
            )}

            {documentDialog.portal}
            {previewDialog.portal}
        </div>
    );
}
