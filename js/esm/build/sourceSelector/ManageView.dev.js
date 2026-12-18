var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * View of the source selector embedding the source management of the course.
 *
 * @module     local_ai_content/sourceSelector/ManageView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { lazy, Suspense } from "react";
import MoodleString from "@moodle/lms/core/String";
const SourceManager = lazy(async () => import("../SourceManager"));
function ManageView({ contextId }) {
  return /* @__PURE__ */ jsxDEV(Suspense, { fallback: /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "loading" }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/ManageView.tsx",
    lineNumber: 44,
    columnNumber: 57
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/ManageView.tsx",
    lineNumber: 44,
    columnNumber: 29
  }, this), children: /* @__PURE__ */ jsxDEV(SourceManager, { contextId, embedded: true }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/ManageView.tsx",
    lineNumber: 45,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/ManageView.tsx",
    lineNumber: 44,
    columnNumber: 9
  }, this);
}
__name(ManageView, "ManageView");
export {
  ManageView
};
//# sourceMappingURL=ManageView.dev.js.map
