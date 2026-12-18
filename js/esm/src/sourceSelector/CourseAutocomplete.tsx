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
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/sourceSelector/CourseAutocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef} from 'react';
import {loadAutocomplete, loadJquery} from '../coreModules';
import {COMPONENT, pluginString} from '../strings';
import Pending from '@moodle/lms/core/pending';
import MoodleString from '@moodle/lms/core/String';

/** A selected course. */
export type SelectedCourse = {
    id: number;
    /** The name shown in the search field. */
    name: string;
};

/** Component props. */
type Props = {
    /** The context of the source selection. */
    contextId: number;
    /** Called with the selected course, null if the selection is cleared. */
    onChange: (course: SelectedCourse | null) => void;
};

/**
 * Render the course search field.
 *
 * @param props Component props.
 * @returns The search field.
 */
export function CourseAutocomplete({contextId, onChange}: Props) {
    const containerReference = useRef<HTMLDivElement>(null);
    // The handler is registered once, so it reads the current callback.
    const onChangeReference = useRef(onChange);
    onChangeReference.current = onChange;
    const id = `local_ai_content-course-search-${contextId}`;

    useEffect(() => {
        // The container is rendered before the effect runs.
        const container = containerReference.current!;
        const select = document.createElement('select');
        select.id = id;
        select.dataset.contextid = String(contextId);
        container.append(select);

        let cancelled = false;
        const pending = new Pending('local_ai_content/CourseAutocomplete:enhance');
        void (async () => {
            try {
                const [autocomplete, jquery] = await Promise.all([loadAutocomplete(), loadJquery()]);
                if (cancelled) {
                    return;
                }

                await autocomplete.enhanceField(
                    `#${id}`,
                    false,
                    'local_ai_content/course_search',
                    pluginString('selector_coursesearch'),
                    false,
                    true,
                    pluginString('selector_coursesearch_nocourse'),
                );
                jquery(select).on('change', () => {
                    const option = select.selectedOptions.item(0);
                    // The empty option is selected while no course is chosen.
                    onChangeReference.current(option === null || option.value === ''
                        ? null
                        : {id: Number(option.value), name: option.text});
                });
            } finally {
                pending.resolve();
            }
        })();

        return () => {
            cancelled = true;
            // Removes the select element together with the elements core/form-autocomplete added.
            container.replaceChildren();
        };
    }, [id, contextId]);

    // The label next to the search field, which takes the remaining width.
    return (
        <div className='d-flex align-items-start gap-3 mb-3'>
            <label className='col-form-label flex-shrink-0' htmlFor={id}>
                <MoodleString identifier='selector_course' component={COMPONENT} />
            </label>
            {/* Managed by core/form-autocomplete, React never renders children into it. */}
            <div ref={containerReference} className='flex-grow-1 local_ai_content-course-search' />
        </div>
    );
}
