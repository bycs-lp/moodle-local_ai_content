var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Moodle core modals with a mount target for React content.
 *
 * @module     local_ai_content/modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { requireAsync } from "@moodle/lms/core/amd";
import Pending from "@moodle/lms/core/pending";
import { getString } from "@moodle/lms/core/stringUtils";
const BODY_REGION = "local_ai_content-modal-body";
const CLOSE_BUTTON = '[data-action="hide"]';
const escapeHtml = /* @__PURE__ */ __name((text) => {
  const element = document.createElement("span");
  element.textContent = text;
  return element.innerHTML;
}, "escapeHtml");
const getModalType = /* @__PURE__ */ __name(async ({ ownButtons, saveLabel }) => {
  if (ownButtons) {
    return ["core/modal", {}];
  }
  if (saveLabel === void 0) {
    return ["core/modal_cancel", { cancel: await getString("closebuttontitle", "core") }];
  }
  return ["core/modal_save_cancel", { save: saveLabel }];
}, "getModalType");
const guardClosing = /* @__PURE__ */ __name((root, modalEvents, onCloseRequest) => {
  const element = root[0];
  const intercept = /* @__PURE__ */ __name((event) => {
    if (onCloseRequest()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }, "intercept");
  element.addEventListener("keydown", (event) => {
    const onCloseButton = event.target instanceof Element && event.target.closest(CLOSE_BUTTON) !== null;
    if (event.key === "Escape" || onCloseButton && (event.key === "Enter" || event.key === " ")) {
      intercept(event);
    }
  }, { capture: true });
  element.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest(CLOSE_BUTTON) !== null) {
      intercept(event);
    }
  }, { capture: true });
  root.on(modalEvents.outsideClick, (event) => {
    if (!onCloseRequest()) {
      event.preventDefault();
    }
  });
}, "guardClosing");
const openModal = /* @__PURE__ */ __name(async (options) => {
  const pending = new Pending("local_ai_content/modal:open");
  try {
    const [modalTypeName, buttons] = await getModalType(options);
    const modalType = await requireAsync(modalTypeName);
    const modalEvents = await requireAsync("core/modal_events");
    const modal = await modalType.create({
      title: escapeHtml(options.title),
      body: "",
      large: true,
      removeOnClose: true,
      buttons
    });
    const root = modal.getRoot();
    modal.setBody(`<div data-region="${BODY_REGION}"></div>`);
    const bodyRoot = root[0].querySelector(`[data-region="${CSS.escape(BODY_REGION)}"]`);
    root.on(modalEvents.save, (event) => {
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
    return { modal, bodyRoot };
  } finally {
    pending.resolve();
  }
}, "openModal");
const closeModal = /* @__PURE__ */ __name(async (modal) => {
  const pending = new Pending("local_ai_content/modal:close");
  try {
    await modal.hide();
  } finally {
    pending.resolve();
  }
}, "closeModal");
export {
  closeModal,
  escapeHtml,
  openModal
};
//# sourceMappingURL=modal.dev.js.map
