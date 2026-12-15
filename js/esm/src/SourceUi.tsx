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
 * UI parts shared by the source selector and the source management, so both list sources alike.
 *
 * @module     local_ai_content/SourceUi
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    type ReactNode,
    use,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {Button, Link} from '@moodlehq/design-system';
import {COMPONENT, pluginString} from './strings';
import MoodleString from '@moodle/lms/core/String';
import {debounce} from '@moodle/lms/core/utils';

/** Milliseconds the filter waits after the last key stroke before it filters the list. */
const FILTER_DELAY = 250;

/**
 * Render the text field filtering the listed sources, reporting its value shortly after the last key stroke.
 *
 * @param props The id of the field, the initial filter and the callback receiving the filter.
 * @returns Filter UI.
 */
export function SourceFilter({id, initialQuery = '', onChange}: {
    id: string;
    initialQuery?: string;
    onChange: (query: string) => void;
}) {
    const [value, setValue] = useState<string>(initialQuery);
    const label = use(pluginString('filter_label'));
    // The debounced function is created once, so it always calls the latest callback.
    const onChangeReference = useRef(onChange);
    onChangeReference.current = onChange;
    const report = useMemo(() => debounce((query: string) => {
        onChangeReference.current(query);
    }, FILTER_DELAY, {pending: true, cancel: true}), []);

    useEffect(() => () => {
        report.cancel?.();
    }, [report]);

    return (
        <div className='input-group mb-3'>
            <span className='input-group-text'><i className='icon fa fa-filter fa-fw m-0' aria-hidden='true' /></span>
            <input
                id={id}
                type='search'
                className='form-control'
                value={value}
                placeholder={use(pluginString('filter_placeholder'))}
                aria-label={label}
                onChange={event => {
                    setValue(event.target.value);
                    report(event.target.value);
                }}
                onKeyDown={event => {
                    // The list filters while typing; Enter must not submit a form the field is embedded in.
                    if (event.key === 'Enter') {
                        event.preventDefault();
                    }
                }}
            />
        </div>
    );
}

/**
 * Render the notice that no source matches the filter.
 *
 * @returns Notice UI.
 */
export function NoFilterMatch() {
    return (
        <div className='text-muted small mb-3' role='status'>
            <MoodleString identifier='filter_nomatch' component={COMPONENT} />
        </div>
    );
}

/**
 * Render the number of selected sources of a group.
 *
 * @param props The number of selected sources and the number of all sources of the group.
 * @returns Count UI.
 */
export function SelectedCount({selected, total}: {selected: number; total: number}) {
    return (
        <span className='small text-muted text-nowrap'>
            <MoodleString identifier='selector_selectedcount' component={COMPONENT} params={{selected, total}} />
        </span>
    );
}

/**
 * Render the button expanding or collapsing the sources of a course section.
 *
 * @param props The name of the section, whether it is expanded, the id of the expanded element and the toggle callback.
 * @returns Toggle UI.
 */
export function SectionToggle({name, expanded, controls, onToggle}: {
    name: string;
    expanded: boolean;
    controls?: string;
    onToggle: () => void;
}) {
    return (
        <Button
            variant='ghost'
            className='flex-grow-1 justify-content-start fw-semibold text-start px-1'
            aria-expanded={expanded}
            aria-controls={controls}
            title={use(pluginString('selector_toggle', name))}
            startIcon={<i className={`icon fa fa-fw m-0 fa-chevron-${expanded ? 'down' : 'right'}`} aria-hidden='true' />}
            label={name}
            onClick={onToggle}
        />
    );
}

/**
 * Render the icon and the name of a source with its type (and further details) below.
 *
 * Sources which are no activity, e.g. documents, get a generic document icon. The icon is aligned with the first line of
 * the name, as names and details may wrap.
 *
 * @param props The id of the checkbox of the source (undefined if it has none), its icon url (empty for sources which are
 * no activity), name, details and the url the name links to.
 * @returns Label UI.
 */
export function SourceLabel({htmlFor, iconUrl, name, details, url}: {
    htmlFor?: string;
    iconUrl: string;
    name: string;
    details: ReactNode;
    url?: string | null;
}) {
    const content = (
        <>
            {/* The icon (16px) is centred on the first line of the name (24px). */}
            {iconUrl === ''
                ? <i className='icon fa fa-file-lines fa-fw mx-0 mb-0 mt-1' aria-hidden='true' />
                : <img src={iconUrl} className='icon activityicon mx-0 mb-0 mt-1' alt='' />}
            <span className='d-flex flex-column'>
                {url === undefined || url === null ? <span>{name}</span> : <a href={url}>{name}</a>}
                <span className='small text-muted'>{details}</span>
            </span>
        </>
    );
    const classes = 'flex-grow-1 mb-0 d-flex align-items-start gap-2';

    // A label without checkbox would label nothing.
    return htmlFor === undefined
        ? <div className={classes}>{content}</div>
        : <label htmlFor={htmlFor} className={classes}>{content}</label>;
}

/**
 * Render the download link of the file of a document created from a file.
 *
 * @param props The file name and the download url.
 * @returns Link UI.
 */
export function DocumentFileLink({name, url}: {name: string; url: string}) {
    return (
        <div className='small'>
            <Link
                href={url}
                label={name}
                aria-label={use(pluginString('manager_documentfile_download', name))}
                startIcon={<i className='icon fa fa-download' aria-hidden='true' />}
            />
        </div>
    );
}
