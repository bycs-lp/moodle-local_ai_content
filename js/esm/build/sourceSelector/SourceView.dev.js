var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Reduced view of the source selector for users who may not change the selection (e.g. students): only the sources the
 * AI uses with their description, for activities a link to the activity and for documents a preview.
 *
 * @module     local_ai_content/sourceSelector/SourceView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { SourceLabel } from "../SourceUi";
import { COMPONENT } from "../strings";
import { SelectorError } from "./Common";
import { DocumentPreviewButton } from "./useDocumentPreview";
import MoodleString from "@moodle/lms/core/String";
function SourceView({ sources, error, onPreviewDocument }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-view", children: [
    sources.length === 0 ? /* @__PURE__ */ jsxDEV("p", { className: "text-muted mb-0", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_readonly_none", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
      lineNumber: 48,
      columnNumber: 50
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
      lineNumber: 48,
      columnNumber: 19
    }, this) : /* @__PURE__ */ jsxDEV("ul", { className: "list-unstyled mb-0", children: sources.map((source) => /* @__PURE__ */ jsxDEV("li", { className: "d-flex align-items-start gap-2 py-2 border-bottom", children: [
      /* @__PURE__ */ jsxDEV(
        SourceLabel,
        {
          iconUrl: source.iconUrl,
          name: source.name,
          details: source.description,
          url: source.url
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
          lineNumber: 53,
          columnNumber: 33
        },
        this
      ),
      source.sourceType === "document" && /* @__PURE__ */ jsxDEV(
        DocumentPreviewButton,
        {
          name: source.name,
          onClick: () => {
            onPreviewDocument(source);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
          lineNumber: 60,
          columnNumber: 37
        },
        this
      )
    ] }, source.id, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
      lineNumber: 52,
      columnNumber: 29
    }, this)) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
      lineNumber: 50,
      columnNumber: 21
    }, this),
    /* @__PURE__ */ jsxDEV(SelectorError, { error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
      lineNumber: 71,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/SourceView.tsx",
    lineNumber: 46,
    columnNumber: 9
  }, this);
}
__name(SourceView, "SourceView");
export {
  SourceView
};
//# sourceMappingURL=SourceView.dev.js.map
