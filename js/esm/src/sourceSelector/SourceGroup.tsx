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
 * Groups of sources in the source selector, optionally split into collapsible course sections.
 *
 * @module     local_ai_content/sourceSelector/SourceGroup
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    type ReactNode,
    use,
    useEffect,
    useRef,
    useState,
} from 'react';
import {Checkbox} from '@moodlehq/design-system';
import type {CourseSection, SourceOption} from '../api/types';
import {isFiltering} from '../filter';
import {SectionToggle} from '../SourceUi';
import {COMPONENT, pluginString} from '../strings';
import {filterSources, type RowContext} from './helpers';
import {SourceRow} from './SourceRow';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the checkbox selecting or deselecting all sources of a group, mixed if only some are selected.
 *
 * @param props The sources of the group, its name and the row context.
 * @returns Checkbox UI.
 */
function BulkCheckbox({id, name, sources, context}: {id: string; name: string; sources: SourceOption[]; context: RowContext}) {
    const count = sources.filter(source => context.selection.has(source.id)).length;
    return (
        <Checkbox
            id={id}
            checked={count > 0 && count === sources.length}
            indeterminate={count > 0 && count < sources.length}
            onChange={() => {
                context.onToggleAll(sources);
            }}
            disabled={context.readOnly}
            hideLabel
            label={use(pluginString('selector_selectgroup', name))}
        />
    );
}

/**
 * Render the sources of one course section as collapsible group.
 *
 * @param props The section, its sources, whether it is expanded initially, the filter and the row context.
 * @returns Section UI.
 */
function CourseSectionGroup({section, sources, initiallyExpanded, filter, context}: {
    section: CourseSection;
    sources: SourceOption[];
    initiallyExpanded: boolean;
    filter: string;
    context: RowContext;
}) {
    const initiallyOpen = initiallyExpanded || sources.some(source => context.selection.has(source.id));
    const [expanded, setExpanded] = useState<boolean>(initiallyOpen);
    const listId = `${context.idPrefix}-section-${section.id}`;

    // Show the matching sources right away; the section can still be collapsed while filtering. Clearing the filter
    // restores whether the section was expanded before.
    const expandedBeforeFilterReference = useRef<boolean | null>(null);
    useEffect(() => {
        if (isFiltering(filter)) {
            setExpanded(current => {
                expandedBeforeFilterReference.current ??= current;
                return true;
            });
        } else if (expandedBeforeFilterReference.current !== null) {
            setExpanded(expandedBeforeFilterReference.current);
            expandedBeforeFilterReference.current = null;
        }
    }, [filter]);

    return (
        <div className='border-top'>
            <div className='d-flex align-items-center gap-2 py-2'>
                <BulkCheckbox id={`${listId}-all`} name={section.name} sources={sources} context={context} />
                <SectionToggle
                    name={section.name}
                    expanded={expanded}
                    controls={listId}
                    onToggle={() => {
                        setExpanded(!expanded);
                    }}
                />
            </div>
            {expanded && (
                <ul id={listId} className='list-unstyled mb-0 ps-4'>
                    {sources.map(source => <SourceRow key={source.id} source={source} context={context} />)}
                </ul>
            )}
        </div>
    );
}

/**
 * Render one group of sources with a bulk checkbox, optionally split into course sections.
 *
 * While filtering, only the matching sources are listed and a group without matching sources is hidden.
 *
 * @param props The title and empty text identifiers, the sources, the sections, the filter, the row context and the
 * actions shown in the group header.
 * @returns Group UI.
 */
export function SourceGroup({titleIdentifier, emptyIdentifier, sources, sections = [], filter, context, actions}: {
    titleIdentifier: string;
    emptyIdentifier: string;
    sources: SourceOption[];
    sections?: CourseSection[];
    filter: string;
    context: RowContext;
    actions?: ReactNode;
}) {
    const title = use(pluginString(titleIdentifier));
    const groupId = `${context.idPrefix}-group`;
    const {visible, sectionsWithSources} = filterSources(filter, sources, sections);

    if (isFiltering(filter) && visible.length === 0) {
        return null;
    }

    return (
        <section className='mb-4'>
            <div className='d-flex align-items-center gap-2 pb-1 border-bottom'>
                {visible.length > 0 && <BulkCheckbox id={`${groupId}-all`} name={title} sources={visible} context={context} />}
                {/* The modal title is an h2, so the groups are h3 in the size of an h6. */}
                <h3 className='h6 mb-0 flex-grow-1'>{title}</h3>
                {actions}
            </div>
            {sources.length === 0 && (
                <div className='text-muted small mt-2'><MoodleString identifier={emptyIdentifier} component={COMPONENT} /></div>
            )}
            {sectionsWithSources.length > 0 && sectionsWithSources.map(entry => (
                <CourseSectionGroup
                    key={entry.section.id}
                    section={entry.section}
                    sources={entry.sources}
                    initiallyExpanded={sectionsWithSources.length === 1}
                    filter={filter}
                    context={context}
                />
            ))}
            {visible.length > 0 && sectionsWithSources.length === 0 && (
                <ul className='list-unstyled mb-0'>
                    {visible.map(source => <SourceRow key={source.id} source={source} context={context} />)}
                </ul>
            )}
        </section>
    );
}
