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
 * Typed loaders of the Moodle core AMD modules used by the plugin.
 *
 * The AMD modules are typed here: the declarations generated from their sources (typeof import('core/...')) lack the
 * inherited static create() of the modal classes and type most results as any. Only the parts used by the plugin are
 * declared.
 *
 * @module     local_ai_content/coreModules
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {requireAsync} from '@moodle/lms/core/amd';

/** The parts of the jQuery wrapped root element of a modal used here. */
export type ModalRoot = {
    [index: number]: HTMLElement;
    on: (event: string, handler: (event: {preventDefault: () => void}) => void) => void;
};

/** A core modal. */
export type MoodleModal = {
    getRoot: () => ModalRoot;
    setBody: (value: string) => void;
    show: () => Promise<void>;
    hide: () => Promise<void>;
    /** Hide the modal and remove it from the page. */
    destroy: () => void;
};

/** The AMD modules core/modal, core/modal_cancel and core/modal_save_cancel. */
type ModalModule = {
    create: (config: {
        title: string;
        body: string;
        footer?: Promise<string>;
        large: boolean;
        removeOnClose: boolean;
        buttons: Record<string, string>;
    }) => Promise<MoodleModal>;
};

/** The modal types used by the plugin. */
export type ModalType = 'core/modal' | 'core/modal_cancel' | 'core/modal_save_cancel';

/** The AMD module core/modal_events. */
type ModalEventsModule = {
    shown: string;
    hidden: string;
    save: string;
    outsideClick: string;
};

/** The AMD module core/templates. */
type TemplatesModule = {
    render: (templateName: string, context: Record<string, unknown>) => Promise<string>;
};

/** The AMD module core/notification. */
type NotificationModule = {
    deleteCancelPromise: (title: string, question: string, deleteLabel: string) => Promise<void>;
};

/** The AMD module core/toast. */
type ToastModule = {
    add: (message: string, options: {type: string; autohide: boolean; closeButton: boolean}) => Promise<void>;
};

/** The AMD module core/ajax. */
type AjaxModule = {
    call: (requests: Array<{methodname: string; args: Record<string, unknown>}>) => Array<Promise<unknown>>;
};

/** The AMD module core/form-autocomplete. */
type AutocompleteModule = {
    // eslint-disable-next-line max-params -- Signature of core/form-autocomplete.
    enhanceField: (
        selector: string,
        tags: boolean,
        ajax: string,
        placeholder: string | Promise<string>,
        caseSensitive: boolean,
        showSuggestions: boolean,
        noSelectionString: string | Promise<string>,
    ) => Promise<unknown>;
};

/** The used part of jQuery, as core/form-autocomplete reports changes as jQuery events only; it has no types in Moodle. */
type JqueryModule = (element: Element) => {on: (event: string, handler: () => void) => void};

/** An instance of the AMD module core_form/modalform, submitting data of type T. */
export type ModalForm<T> = {
    events: {FORM_SUBMITTED: string};
    addEventListener: (event: string, listener: (event: CustomEvent<T>) => void) => void;
    show: () => Promise<void>;
};

/** The AMD module core_form/modalform. */
type ModalFormClass = new <T>(config: {
    formClass: string;
    args: Record<string, number>;
    modalConfig: {title: string};
    returnFocus: HTMLElement | null;
}) => ModalForm<T>;

/**
 * Load a modal type.
 *
 * @param type The AMD module of the modal type.
 * @returns The modal type.
 */
export const loadModal = async (type: ModalType): Promise<ModalModule> => requireAsync<ModalModule>(type);

/**
 * Load the events of core modals.
 *
 * @returns The AMD module core/modal_events.
 */
export const loadModalEvents = async (): Promise<ModalEventsModule> => requireAsync<ModalEventsModule>('core/modal_events');

/**
 * Load the template renderer.
 *
 * @returns The AMD module core/templates.
 */
export const loadTemplates = async (): Promise<TemplatesModule> => requireAsync<TemplatesModule>('core/templates');

/**
 * Load the notifications.
 *
 * @returns The AMD module core/notification.
 */
export const loadNotification = async (): Promise<NotificationModule> =>
    requireAsync<NotificationModule>('core/notification');

/**
 * Load the toasts.
 *
 * @returns The AMD module core/toast.
 */
export const loadToast = async (): Promise<ToastModule> => requireAsync<ToastModule>('core/toast');

/**
 * Load the AJAX module calling external functions.
 *
 * @returns The AMD module core/ajax.
 */
export const loadAjax = async (): Promise<AjaxModule> => requireAsync<AjaxModule>('core/ajax');

/**
 * Load the autocomplete enhancing select elements.
 *
 * @returns The AMD module core/form-autocomplete.
 */
export const loadAutocomplete = async (): Promise<AutocompleteModule> =>
    requireAsync<AutocompleteModule>('core/form-autocomplete');

/**
 * Load jQuery.
 *
 * @returns jQuery.
 */
export const loadJquery = async (): Promise<JqueryModule> => requireAsync<JqueryModule>('jquery');

/**
 * Load the modal forms.
 *
 * @returns The AMD module core_form/modalform.
 */
export const loadModalForm = async (): Promise<ModalFormClass> => requireAsync<ModalFormClass>('core_form/modalform');
