var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Small UI parts shared by the views of the source selector: string buttons, help, warnings and errors.
 *
 * @module     local_ai_content/source_selector/common
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { Fragment, use } from "react";
import { Button } from "@moodlehq/design-system";
import { COMPONENT, pluginString } from "../strings";
import { getSizeString, MODE_ICONS, MODES } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
function StringButton({ identifier, component = COMPONENT, ...props }) {
  return /* @__PURE__ */ jsxDEV(Button, { ...props, label: use(getString(identifier, component)) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
    lineNumber: 42,
    columnNumber: 12
  }, this);
}
__name(StringButton, "StringButton");
function SelectorError({ error }) {
  return error !== null && /* @__PURE__ */ jsxDEV("div", { className: "text-danger small mt-2", role: "alert", children: error }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
    lineNumber: 52,
    columnNumber: 30
  }, this);
}
__name(SelectorError, "SelectorError");
function TotalWarning({ length }) {
  const [sizeIdentifier, sizeParameter] = getSizeString(length);
  const size = use(pluginString(sizeIdentifier, sizeParameter));
  return /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning small py-2", role: "status", children: [
    /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-exclamation-triangle me-1", "aria-hidden": "true" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 66,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_totalwarning", component: COMPONENT, params: size }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 67,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
    lineNumber: 65,
    columnNumber: 9
  }, this);
}
__name(TotalWarning, "TotalWarning");
function ModeHelp() {
  return /* @__PURE__ */ jsxDEV("details", { className: "mb-3 border rounded p-2", children: [
    /* @__PURE__ */ jsxDEV("summary", { className: "fw-semibold", children: [
      /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-circle-question me-1", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
        lineNumber: 81,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_help_heading", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
        lineNumber: 82,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 80,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("dl", { className: "mb-0 mt-2", children: MODES.map((mode) => /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV("dt", { children: [
        /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${MODE_ICONS[mode]} me-1`, "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
          lineNumber: 88,
          columnNumber: 29
        }, this),
        /* @__PURE__ */ jsxDEV(MoodleString, { identifier: `selector_mode_${mode}`, component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
          lineNumber: 89,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
        lineNumber: 87,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("dd", { className: "mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: `selector_mode_${mode}_help`, component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
        lineNumber: 92,
        columnNumber: 29
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
        lineNumber: 91,
        columnNumber: 25
      }, this)
    ] }, mode, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 86,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 84,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "small text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_help_tip", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 98,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
      lineNumber: 97,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/common.tsx",
    lineNumber: 79,
    columnNumber: 9
  }, this);
}
__name(ModeHelp, "ModeHelp");
export {
  ModeHelp,
  SelectorError,
  StringButton,
  TotalWarning
};
//# sourceMappingURL=common.dev.js.map
