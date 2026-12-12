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
 * Moodle core modals with a mount target for React content.
 *
 * @module     local_ai_content/modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {requireAsync} from '@moodle/lms/core/amd';
import Pending from '@moodle/lms/core/pending';
import {getString} from '@moodle/lms/core/stringUtils';

/*
 * The AMD modules are typed locally: the declarations generated from their sources (typeof import('core/...')) lack the
 * inherited static create() of the modal classes and type most results as any.
 */

/** The parts of the jQuery wrapped modal root element used here. */
type ModalRoot = {
    [index: number]: HTMLElement;
    on: (event: string, handler: (event: {preventDefault: () => void}) => void) => void;
};

export type MoodleModal = {
    getRoot: () => ModalRoot;
    setBody: (value: string) => void;
    show: () => Promise<void>;
    hide: () => Promise<void>;
};

/** The parts of the AMD modules core/modal, core/modal_cancel and core/modal_save_cancel used here. */
type ModalModule = {
    create: (config: {
        title: string;
        body: string;
        large: boolean;
        removeOnClose: boolean;
        buttons: Record<string, string>;
    }) => Promise<MoodleModal>;
};

/** The parts of the AMD module core/modal_events used here. */
type ModalEventsModule = {
    shown: string;
    hidden: string;
    save: string;
    outsideClick: string;
};

/** Options for opening a modal. */
export type ModalOptions = {
    /** Plain text, it is escaped as core modals render the title as HTML. */
    title: string;
    /** Label of the save button. Without it, the modal only has a close button. */
    saveLabel?: string;
    /** Whether the content renders its own buttons; the modal then has no footer buttons and ignores saveLabel. */
    ownButtons?: boolean;
    /** Called on save; the modal stays open, close it with {@link closeModal} once saved. */
    onSave?: () => void;
    /**
     * Called when the user closes the modal with the close button, the Escape key or a click outside of it.
     *
     * @returns Whether the modal may close; if not, the caller closes it later with {@link closeModal}, e.g. after
     * a confirmation.
     */
    onCloseRequest?: () => boolean;
    onShown?: () => void;
    onHidden?: () => void;
};

/** The region the React content is mounted into. */
const BODY_REGION = 'local_ai_content-modal-body';

/** The close button in the header of core modals. */
const CLOSE_BUTTON = '[data-action="hide"]';

/**
 * Escape plain text for core modals and notifications, which render their title and texts as HTML.
 *
 * @param text The plain text, e.g. a string containing the name of a source.
 * @returns The HTML representing the text.
 */
export const escapeHtml = (text: string): string => {
    const element = document.createElement('span');
    element.textContent = text;
    return element.innerHTML;
};

/**
 * Return the AMD module and the footer buttons of a modal.
 *
 * @param options Whether the content renders its own buttons and the label of the save button.
 * @returns The AMD module name and the footer buttons.
 */
const getModalType = async ({ownButtons, saveLabel}: ModalOptions): Promise<[string, Record<string, string>]> => {
    if (ownButtons) {
        return ['core/modal', {}];
    }

    if (saveLabel === undefined) {
        return ['core/modal_cancel', {cancel: await getString('closebuttontitle', 'core')}];
    }

    return ['core/modal_save_cancel', {save: saveLabel}];
};

/**
 * Ask before the user closes a modal with the close button, the Escape key or a click outside of it.
 *
 * Core modals only allow preventing the click outside, the close button and the Escape key hide the modal directly.
 * Therefore, these are intercepted in the capture phase on the modal root, before the handlers of the core modal get
 * them.
 *
 * @param root The root of the modal.
 * @param modalEvents The events of core modals.
 * @param onCloseRequest Returns whether the modal may close.
 */
const guardClosing = (root: ModalRoot, modalEvents: ModalEventsModule, onCloseRequest: () => boolean): void => {
    const element = root[0];
    /**
     * Stop an event closing the modal unless the modal may close.
     *
     * @param event The event closing the modal.
     */
    const intercept = (event: Event) => {
        if (onCloseRequest()) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
    };

    element.addEventListener('keydown', event => {
        const onCloseButton = event.target instanceof Element && event.target.closest(CLOSE_BUTTON) !== null;
        if (event.key === 'Escape' || (onCloseButton && (event.key === 'Enter' || event.key === ' '))) {
            intercept(event);
        }
    }, {capture: true});
    element.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest(CLOSE_BUTTON) !== null) {
            intercept(event);
        }
    }, {capture: true});
    root.on(modalEvents.outsideClick, event => {
        if (!onCloseRequest()) {
            event.preventDefault();
        }
    });
};

/**
 * Open a large Moodle core modal and provide a mount target for React content.
 *
 * @param options Title, buttons and callbacks of the modal.
 * @returns The modal and the element to render its body into.
 */
export const openModal = async (options: ModalOptions): Promise<{modal: MoodleModal; bodyRoot: HTMLElement}> => {
    const pending = new Pending('local_ai_content/modal:open');
    try {
        const [modalTypeName, buttons] = await getModalType(options);
        const modalType = await requireAsync<ModalModule>(modalTypeName);
        const modalEvents = await requireAsync<ModalEventsModule>('core/modal_events');

        const modal = await modalType.create({
            title: escapeHtml(options.title),
            body: '',
            large: true,
            removeOnClose: true,
            buttons,
        });

        // Core modals only accept HTML as body, so an empty region is rendered and React content is mounted into it.
        const root = modal.getRoot();
        modal.setBody(`<div data-region="${BODY_REGION}"></div>`);
        // The region has just been rendered into the modal.
        const bodyRoot = root[0].querySelector<HTMLElement>(`[data-region="${CSS.escape(BODY_REGION)}"]`)!;

        root.on(modalEvents.save, event => {
            // Keep the modal open, e.g. to show validation errors.
            event.preventDefault();
            options.onSave?.();
        });
        if (options.onCloseRequest) {
            guardClosing(root, modalEvents, options.onCloseRequest);
        }

        if (options.onShown) {
            root.on(modalEvents.shown, options.onShown);
        }

        if (options.onHidden) {
            root.on(modalEvents.hidden, options.onHidden);
        }

        await modal.show();
        return {modal, bodyRoot};
    } finally {
        pending.resolve();
    }
};

/**
 * Close a modal opened with {@link openModal}.
 *
 * @param modal The modal to close.
 */
export const closeModal = async (modal: MoodleModal): Promise<void> => {
    const pending = new Pending('local_ai_content/modal:close');
    try {
        await modal.hide();
    } finally {
        pending.resolve();
    }
};
