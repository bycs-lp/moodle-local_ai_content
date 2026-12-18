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
 * Button opening the source selector of a context in a modal, e.g. in the header of the AI chat.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search"). The button warns if a selected source is
 * outdated.
 *
 * @module     local_ai_content/SourceSelector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use, useRef, useState} from 'react';
import {Button} from '@moodlehq/design-system';
import type {SelectionMode} from './api/types';
import {ownSources} from './sourceSelector/helpers';
import {type LoadedSources, useSelectableSources} from './sourceSelector/useSelectableSources';
import {openSourceSelectorModal} from './SourceSelectorModal';
import {pluginString, StringsProvider} from './strings';

/** Component props passed from the Mustache template via data-react-props. */
type Props = {
    /** The Moodle context ID for which source selection is managed. */
    contextId: number;
    /** How a newly selected source is used, if the source supports it. */
    defaultMode?: SelectionMode;
};

/**
 * Context source selector launcher.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceSelector(props: Props) {
    return (
        <StringsProvider>
            <SourceSelectorLauncher {...props} />
        </StringsProvider>
    );
}

/**
 * Return whether a selected source of the stored selection is answered from outdated content.
 *
 * @param loaded The loaded sources and the stored selection, null until they are loaded.
 * @returns Whether a selected source is outdated.
 */
const hasOutdatedSelection = (loaded: LoadedSources | null): boolean => loaded !== null
    && [...ownSources(loaded.sources), ...loaded.externalSources]
        .some(source => source.outdated && loaded.selection.has(source.id));

/**
 * Render the launcher once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function SourceSelectorLauncher({contextId, defaultMode = 'search'}: Props) {
    const [loaded, setLoaded] = useState<LoadedSources | null>(null);
    const {loading, sources, refresh} = useSelectableSources(contextId, {
        onLoaded: setLoaded,
        // The launcher only uses the sources for its warning, the selector shows the error.
        onError: () => undefined,
    });
    /** Whether the modal is open, so a second click does not open another one. */
    const openReference = useRef<boolean>(false);

    // Users who may not change the selection only view the sources, so they get neither the selecting title nor the
    // warning about outdated sources, which only users managing the sources can fix.
    const canSelect = loading || sources.canSelect;
    const launcherLabel = use(pluginString(canSelect ? 'selector_launcher' : 'selector_title_readonly'));
    // Chat requests use the selected sources, so warn if at least one of them is answered from outdated content.
    const showOutdated = canSelect && hasOutdatedSelection(loaded);
    const launcherTitle = showOutdated
        ? `${launcherLabel} – ${use(pluginString('selectedsourcesoutdated'))}`
        : launcherLabel;

    const open = async () => {
        if (openReference.current) {
            return;
        }

        openReference.current = true;
        try {
            await openSourceSelectorModal(contextId, {defaultMode});
        } finally {
            openReference.current = false;
        }

        // The selection may have been saved and sources may have been made available to AI meanwhile.
        refresh();
    };

    // Sized like the other icon buttons of the chat header.
    return (
        <Button
            variant='ghost'
            className='btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher'
            title={launcherTitle}
            aria-label={launcherTitle}
            startIcon={<i className='fa fa-paperclip' aria-hidden='true' />}
            endIcon={showOutdated
                ? <i className='fa fa-exclamation-triangle local_ai_content-source-selector-outdated' aria-hidden='true' />
                : undefined}
            onClick={() => {
                void open();
            }}
        />
    );
}
