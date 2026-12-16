var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Buttons of the source selector variants saving the selection themselves (modal and page).
 *
 * @module     local_ai_content/sourceSelector/SaveActions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { COMPONENT } from "../strings";
import { StringButton } from "./Common";
import MoodleString from "@moodle/lms/core/String";
function SaveActions({ saving, changed, onSave, cancelButton }) {
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    saving && /* @__PURE__ */ jsxDEV("span", { className: "text-muted small me-auto", role: "status", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_saving", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SaveActions.tsx",
      lineNumber: 47,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SaveActions.tsx",
      lineNumber: 46,
      columnNumber: 17
    }, this),
    cancelButton,
    /* @__PURE__ */ jsxDEV(
      StringButton,
      {
        variant: "primary",
        identifier: "savechanges",
        component: "core",
        onClick: onSave,
        disabled: saving || !changed
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SaveActions.tsx",
        lineNumber: 51,
        columnNumber: 13
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/SaveActions.tsx",
    lineNumber: 44,
    columnNumber: 9
  }, this);
}
__name(SaveActions, "SaveActions");
export {
  SaveActions
};
//# sourceMappingURL=SaveActions.dev.js.map
