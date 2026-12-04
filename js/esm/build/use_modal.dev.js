var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook managing a Moodle core modal with React content.
 *
 * @module     local_ai_content/use_modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import {
  closeModal,
  openModal
} from "./modal";
function useModal() {
  const [bodyRoot, setBodyRoot] = useState(null);
  const modalReference = useRef(null);
  const openingReference = useRef(false);
  const unmountedReference = useRef(false);
  const open = /* @__PURE__ */ __name(async (options) => {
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
        }
      });
      if (unmountedReference.current) {
        await closeModal(result.modal);
        return;
      }
      modalReference.current = result.modal;
      setBodyRoot(result.bodyRoot);
    } finally {
      openingReference.current = false;
    }
  }, "open");
  const close = /* @__PURE__ */ __name(async () => {
    if (modalReference.current) {
      await closeModal(modalReference.current);
    }
  }, "close");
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
    isOpen: /* @__PURE__ */ __name(() => openingReference.current || modalReference.current !== null, "isOpen")
  };
}
__name(useModal, "useModal");
export {
  useModal
};
//# sourceMappingURL=use_modal.dev.js.map
