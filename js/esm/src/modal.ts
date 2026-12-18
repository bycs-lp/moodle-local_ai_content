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

import type {ComponentType} from 'react';
import {
    loadModal,
    loadModalEvents,
    type ModalRoot,
    type ModalType,
    type MoodleModal,
} from './coreModules';
import {escapeHtml} from './html';
import {mountReactApp, unmountReactApp} from '@moodle/lms/core/mount';
import Pending from '@moodle/lms/core/pending';
import {getString} from '@moodle/lms/core/stringUtils';

/** Options for opening a modal. */
export type ModalOptions = {
    /** Plain text, it is escaped as core modals render the title as HTML. */
    title: string;
    /** Label of the save button. Without it, the modal only has a close button. */
    saveLabel?: string;
    /**
     * Whether the content renders its own title and buttons: the modal shows no header and no footer, its body has no
     * padding and a fixed height, and saveLabel is ignored. The title remains the accessible name of the modal.
     */
    frameless?: boolean;
    /** Whether the modal has no footer, as the content renders its own buttons; saveLabel is ignored. */
    noFooter?: boolean;
    /** Whether the modal has the default size of core modals instead of the large one, e.g. for a short question. */
    small?: boolean;
    /** Called on save; the modal stays open, close it with {@link closeModal} once saved. */
    onSave?: () => void;
    /**
     * Called when the user closes the modal with the close button or the Escape key. A click outside of the modal never
     * closes it.
     *
     * @returns Whether the modal may close; if not, the caller closes it later with {@link closeModal}, e.g. after
     * a confirmation.
     */
    onCloseRequest?: () => boolean;
    onShown?: () => void;
    onHidden?: () => void;
};

/** The class of the element the React content is mounted into; styles.css styles it in frameless modals. */
const BODY_CLASS = 'local_ai_content-modal-body';

/** The close button in the header of core modals. */
const CLOSE_BUTTON = '[data-action="hide"]';

/**
 * Return the AMD module and the footer buttons of a modal.
 *
 * @param options Whether the content renders its own title and buttons or only its own buttons, and the label of the save
 * button.
 * @returns The AMD module and the footer buttons.
 */
const getModalType = async ({frameless, noFooter, saveLabel}: ModalOptions): Promise<[ModalType, Record<string, string>]> => {
    if (frameless === true || noFooter === true) {
        return ['core/modal', {}];
    }

    if (saveLabel === undefined) {
        return ['core/modal_cancel', {cancel: await getString('closebuttontitle', 'core')}];
    }

    return ['core/modal_save_cancel', {save: saveLabel}];
};

/**
 * Ask before the user closes a modal with the close button or the Escape key.
 *
 * Core modals hide the modal directly on the close button and the Escape key. Therefore, these are intercepted in the
 * capture phase on the modal root, before the handlers of the core modal get them.
 *
 * @param root The root of the modal.
 * @param onCloseRequest Returns whether the modal may close.
 */
const guardClosing = (root: ModalRoot, onCloseRequest: () => boolean): void => {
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
};

/**
 * Open a Moodle core modal and provide a mount target for React content.
 *
 * @param options Title, size, buttons and callbacks of the modal.
 * @returns The modal and the element to render its body into.
 */
export const openModal = async (options: ModalOptions): Promise<{modal: MoodleModal; bodyRoot: HTMLElement}> => {
    const pending = new Pending('local_ai_content/modal:open');
    try {
        const [modalTypeName, buttons] = await getModalType(options);
        const modalType = await loadModal(modalTypeName);
        const modalEvents = await loadModalEvents();

        const modal = await modalType.create({
            title: escapeHtml(options.title),
            body: '',
            large: options.small !== true,
            removeOnClose: true,
            buttons,
        });

        // Core modals only accept HTML as body, so an empty element is rendered and React content is mounted into it.
        const root = modal.getRoot();
        modal.setBody(`<div class="${BODY_CLASS}"></div>`);
        // The element has just been rendered into the modal.
        const bodyRoot = root[0].querySelector<HTMLElement>(`.${BODY_CLASS}`)!;

        if (options.frameless) {
            // Core modals always render their dialog. The hidden header still provides the accessible name.
            root[0].querySelector('.modal-dialog')!.classList.add('local_ai_content-modal-frameless');
        }

        root.on(modalEvents.save, event => {
            // Keep the modal open, e.g. to show validation errors.
            event.preventDefault();
            options.onSave?.();
        });
        // A click outside of the modal must not close it, e.g. a click next to it while editing would lose the input.
        root.on(modalEvents.outsideClick, event => {
            event.preventDefault();
        });
        if (options.onCloseRequest) {
            guardClosing(root, options.onCloseRequest);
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
 * Close a modal opened with {@link openModal} and remove it from the page.
 *
 * @param modal The modal to close.
 */
export const closeModal = async (modal: MoodleModal): Promise<void> => {
    const pending = new Pending('local_ai_content/modal:close');
    try {
        // Hiding alone would keep the modal in the page; onHidden is called nevertheless.
        modal.destroy();
    } finally {
        pending.resolve();
    }
};

/**
 * Open a Moodle core modal with a React component as its own root, for content not rendered by a mounted component, e.g.
 * modals opened from AMD modules. The component is unmounted when the modal is closed.
 *
 * @param options Title, size, buttons and callbacks of the modal.
 * @param component The component rendered into the body of the modal.
 * @param getProps Return the props of the component, which may close the modal.
 * @returns The opened modal, e.g. to close it with {@link closeModal}.
 */
export const openReactModal = async <P extends Record<string, unknown>>(
    options: ModalOptions,
    component: ComponentType<P>,
    getProps: (modal: MoodleModal) => P,
): Promise<MoodleModal> => {
    let container: HTMLElement | null = null;
    const {modal, bodyRoot} = await openModal({
        ...options,
        onHidden() {
            options.onHidden?.();
            // The modal may be closed by an event handler of the component, which must finish before it is unmounted.
            queueMicrotask(() => {
                if (container !== null) {
                    unmountReactApp(container);
                }
            });
        },
    });
    container = bodyRoot;
    mountReactApp(bodyRoot, component, getProps(modal));
    return modal;
};
