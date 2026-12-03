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
 * React hook keeping the filter and the expanded course sections of the source management.
 *
 * @module     local_ai_content/source_manager/use_overview_filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useRef, useState} from 'react';
import type {SourceOverview} from '../api/types';
import {isFiltering} from '../source_ui';
import {filterOverview, setIds} from './helpers';

/**
 * Keep the filter of the listed sources and the expanded course sections.
 *
 * @param payload The listed sources.
 * @returns The course sections, the sources matching the filter and the callbacks changing filter and sections.
 */
export function useOverviewFilter(payload: SourceOverview) {
    /** The expanded course sections, null until the user expands or collapses a section. */
    const [expandedSections, setExpandedSections] = useState<Set<number> | null>(null);
    /** The filter of the listed sources, empty for all sources. */
    const [filter, setFilter] = useState<string>('');
    /** The expanded course sections before the filter was entered, restored when it is cleared. */
    const expandedBeforeFilterReference = useRef<Set<number> | null>(null);

    const sectionsWithModules = payload.courseSections
        .map(section => ({section, rows: payload.modules.filter(row => row.sectionId === section.id)}))
        .filter(entry => entry.rows.length > 0);
    // As in the source selector, a single section is expanded; otherwise the sections with shared activities.
    const expanded = expandedSections ?? new Set(sectionsWithModules
        .filter(entry => sectionsWithModules.length === 1 || entry.rows.some(row => row.enabled))
        .map(entry => entry.section.id));

    // The filter matches activities by name, type and course section, documents by name and description.
    const filtered = filterOverview(filter, sectionsWithModules, payload);

    const changeFilter = (query: string) => {
        setFilter(query);
        // Show the matching activities right away; the sections can still be collapsed while filtering. Clearing the
        // filter restores the sections expanded before.
        if (isFiltering(query)) {
            if (!isFiltering(filter)) {
                expandedBeforeFilterReference.current = expandedSections;
            }

            const matching = filterOverview(query, sectionsWithModules, payload).visibleSections;
            setExpandedSections(new Set(matching.map(entry => entry.section.id)));
        } else if (isFiltering(filter)) {
            setExpandedSections(expandedBeforeFilterReference.current);
        }
    };

    const toggleSection = (sectionId: number) => {
        setExpandedSections(setIds(expanded, [sectionId], !expanded.has(sectionId)));
    };

    return {
        sectionsWithModules,
        expanded,
        filtered,
        changeFilter,
        toggleSection,
    };
}
