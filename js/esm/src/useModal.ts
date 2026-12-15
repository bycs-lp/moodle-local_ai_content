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
 * React hook managing a Moodle core modal with React content.
 *
 * @module     local_ai_content/useModal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, useState} from 'react';
import type {MoodleModal} from './coreModules';
import {closeModal, openModal, type ModalOptions} from './modal';

/** A Moodle core modal managed by {@link useModal}. */
export type ModalHandle = {
    /** The element to render the content into with createPortal, null while the modal is closed. */
    bodyRoot: HTMLElement | null;
    /** Open the modal; onHidden is called before the body root is reset. */
    open: (options: ModalOptions) => Promise<void>;
    /** Close the modal if it is open. */
    close: () => Promise<void>;
    /** Whether the modal is open or being opened. */
    isOpen: () => boolean;
};

/**
 * Manage a Moodle core modal with React content; the modal is closed when the component unmounts.
 *
 * @returns The modal handle.
 */
export function useModal(): ModalHandle {
    const [bodyRoot, setBodyRoot] = useState<HTMLElement | null>(null);
    const modalReference = useRef<MoodleModal | null>(null);
    const openingReference = useRef<boolean>(false);
    const unmountedReference = useRef<boolean>(false);

    const open = async (options: ModalOptions) => {
        // A second call while the modal is open or being opened, e.g. by a double click, must not open another modal.
        if (openingReference.current || modalReference.current) {
            return;
        }

        openingReference.current = true;
        try {
            const result = await openModal({
                ...options,
                onHidden() {
                    options.onHidden?.();
                    setBodyRoot(null);
                    modalReference.current = null;
                },
            });
            if (unmountedReference.current) {
                // The component was unmounted while the modal was being opened.
                await closeModal(result.modal);
                return;
            }

            modalReference.current = result.modal;
            setBodyRoot(result.bodyRoot);
        } finally {
            openingReference.current = false;
        }
    };

    const close = async () => {
        if (modalReference.current) {
            await closeModal(modalReference.current);
        }
    };

    useEffect(() => {
        unmountedReference.current = false;
        return () => {
            unmountedReference.current = true;
            if (!modalReference.current) {
                return;
            }

            void closeModal(modalReference.current);
            modalReference.current = null;
        };
    }, []);

    return {
        bodyRoot,
        open,
        close,
        isOpen: () => openingReference.current || modalReference.current !== null,
    };
}
