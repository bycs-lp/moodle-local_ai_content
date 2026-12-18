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
 * Frame of the views of the source selector: title bar with the navigation, scrolling content and button bar.
 *
 * @module     local_ai_content/sourceSelector/PanelFrame
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    createContext,
    use,
    useEffect,
    useRef,
    type ReactNode,
} from 'react';
import {StringButton} from './Common';

/** What the frame of every view gets from the selector. */
type PanelFrameSettings = {
    /** The button closing the selector, null if it cannot be closed, i.e. is embedded into a page. */
    closeButton: ReactNode;
    /** Whether the user has switched the view, so the frame of the new view gets the focus. */
    focusOnMount: boolean;
};

/** The settings of the frame, provided by the selector panel. */
export const PanelFrameContext = createContext<PanelFrameSettings>({closeButton: null, focusOnMount: false});

/**
 * Render a view of the selector in its frame. It fills the height of its container, the content scrolls between the
 * title bar and the button bar. When the user switches to the view, its navigation button (or else its title) gets the
 * focus, so keyboard and screen reader users continue in the new view.
 *
 * @param props The title, the navigation button and the buttons of the view and its content.
 * @returns Frame UI.
 */
export function PanelFrame({title, navigation, footer, children}: {
    title: ReactNode;
    navigation?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
}) {
    const {closeButton, focusOnMount} = use(PanelFrameContext);
    const titleReference = useRef<HTMLHeadingElement>(null);
    const navigationReference = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        if (!focusOnMount) {
            return;
        }

        // Both are rendered before the effect runs; not every view has a navigation button.
        const navigationButton = navigationReference.current!.firstElementChild;
        (navigationButton instanceof HTMLButtonElement ? navigationButton : titleReference.current!).focus();
    }, [focusOnMount]);

    return (
        <div className='local_ai_content-source-selector-panel'>
            <div className='local_ai_content-source-selector-header border-bottom p-3'>
                <h2 ref={titleReference} className='h5 mb-0' tabIndex={-1}>{title}</h2>
                <div className='d-flex align-items-center gap-2'>
                    <span ref={navigationReference}>{navigation}</span>
                    {closeButton}
                </div>
            </div>
            <div className='local_ai_content-source-selector-body p-3'>{children}</div>
            {footer !== undefined && (
                <div className='local_ai_content-source-selector-footer border-top p-3'>{footer}</div>
            )}
        </div>
    );
}

/**
 * Render the button in the title bar returning to the previous view or step.
 *
 * @param props The callback returning and whether the button is disabled.
 * @returns Button UI.
 */
export function BackButton({onClick, disabled = false}: {onClick: () => void; disabled?: boolean}) {
    return (
        <StringButton
            variant='secondary'
            identifier='back'
            component='core'
            startIcon={<i className='icon fa fa-arrow-left' aria-hidden='true' />}
            onClick={onClick}
            disabled={disabled}
        />
    );
}
