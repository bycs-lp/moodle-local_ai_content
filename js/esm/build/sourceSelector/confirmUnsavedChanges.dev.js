var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Dialog asking what to do with unsaved changes of the source selection.
 *
 * @module     local_ai_content/sourceSelector/confirmUnsavedChanges
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { closeModal, openReactModal } from "../modal";
import { pluginString, StringsProvider } from "../strings";
import { StringButton } from "./Common";
function UnsavedChangesDialog({ question, canSave, onDecide }) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: [
    /* @__PURE__ */ jsxDEV("p", { children: question }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
      lineNumber: 51,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-end gap-2", children: [
      /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "outline-danger",
          className: canSave ? "me-auto" : void 0,
          identifier: canSave ? "selector_dontsave" : "selector_discard",
          onClick: () => {
            onDecide("discard");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
          lineNumber: 53,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "secondary",
          identifier: "cancel",
          component: "core",
          onClick: () => {
            onDecide("cancel");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
          lineNumber: 62,
          columnNumber: 17
        },
        this
      ),
      canSave && /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "primary",
          identifier: "save",
          component: "core",
          onClick: () => {
            onDecide("save");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
          lineNumber: 71,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
      lineNumber: 52,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/confirmUnsavedChanges.tsx",
    lineNumber: 50,
    columnNumber: 9
  }, this);
}
__name(UnsavedChangesDialog, "UnsavedChangesDialog");
const confirmUnsavedChanges = /* @__PURE__ */ __name(async ({ canSave }) => {
  const question = await pluginString(canSave ? "selector_unsavedchanges_confirm" : "selector_discardchanges_confirm");
  const title = await pluginString("selector_unsavedchanges");
  return new Promise((resolve) => {
    void openReactModal(
      {
        title,
        small: true,
        noFooter: true,
        // Only the first decision counts, so hiding after a button has been clicked changes nothing.
        onHidden() {
          resolve("cancel");
        }
      },
      UnsavedChangesDialog,
      (modal) => ({
        question,
        canSave,
        onDecide(decision) {
          resolve(decision);
          void closeModal(modal);
        }
      })
    );
  });
}, "confirmUnsavedChanges");
export {
  confirmUnsavedChanges
};
//# sourceMappingURL=confirmUnsavedChanges.dev.js.map
