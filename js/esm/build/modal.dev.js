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
import {
  loadModal,
  loadModalEvents
} from "./coreModules";
import { escapeHtml } from "./html";
import { mountReactApp, unmountReactApp } from "@moodle/lms/core/mount";
import Pending from "@moodle/lms/core/pending";
import { getString } from "@moodle/lms/core/stringUtils";
const BODY_CLASS = "local_ai_content-modal-body";
const CLOSE_BUTTON = '[data-action="hide"]';
const getModalType = /* @__PURE__ */ __name(async ({ frameless, noFooter, saveLabel }) => {
  if (frameless === true || noFooter === true) {
    return ["core/modal", {}];
  }
  if (saveLabel === void 0) {
    return ["core/modal_cancel", { cancel: await getString("closebuttontitle", "core") }];
  }
  return ["core/modal_save_cancel", { save: saveLabel }];
}, "getModalType");
const guardClosing = /* @__PURE__ */ __name((root, onCloseRequest) => {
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
}, "guardClosing");
const openModal = /* @__PURE__ */ __name(async (options) => {
  const pending = new Pending("local_ai_content/modal:open");
  try {
    const [modalTypeName, buttons] = await getModalType(options);
    const modalType = await loadModal(modalTypeName);
    const modalEvents = await loadModalEvents();
    const modal = await modalType.create({
      title: escapeHtml(options.title),
      body: "",
      large: options.small !== true,
      removeOnClose: true,
      buttons
    });
    const root = modal.getRoot();
    modal.setBody(`<div class="${BODY_CLASS}"></div>`);
    const bodyRoot = root[0].querySelector(`.${BODY_CLASS}`);
    if (options.frameless) {
      root[0].querySelector(".modal-dialog").classList.add("local_ai_content-modal-frameless");
    }
    root.on(modalEvents.save, (event) => {
      event.preventDefault();
      options.onSave?.();
    });
    root.on(modalEvents.outsideClick, (event) => {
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
    return { modal, bodyRoot };
  } finally {
    pending.resolve();
  }
}, "openModal");
const closeModal = /* @__PURE__ */ __name(async (modal) => {
  const pending = new Pending("local_ai_content/modal:close");
  try {
    modal.destroy();
  } finally {
    pending.resolve();
  }
}, "closeModal");
const openReactModal = /* @__PURE__ */ __name(async (options, component, getProps) => {
  let container = null;
  const { modal, bodyRoot } = await openModal({
    ...options,
    onHidden() {
      options.onHidden?.();
      queueMicrotask(() => {
        if (container !== null) {
          unmountReactApp(container);
        }
      });
    }
  });
  container = bodyRoot;
  mountReactApp(bodyRoot, component, getProps(modal));
  return modal;
}, "openReactModal");
export {
  closeModal,
  openModal,
  openReactModal
};
//# sourceMappingURL=modal.dev.js.map
