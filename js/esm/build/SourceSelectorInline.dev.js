var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * React component selecting the sources of a context, embedded into the page instead of a modal.
 *
 * Like {@link module:local_ai_content/SourceSelector} it saves the selection of the context via the REST API, so other
 * plugins (e.g. a question generator) can embed it into their own pages.
 *
 * @module     local_ai_content/SourceSelectorInline
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useRef } from "react";
import { confirmUnsavedChanges } from "./sourceSelector/confirmUnsavedChanges";
import { SelectorPanel } from "./sourceSelector/SelectorPanel";
import { useSelection } from "./sourceSelector/useSelection";
import { useUnsavedChangesGuard } from "./sourceSelector/useUnsavedChangesGuard";
import { COMPONENT, StringsProvider } from "./strings";
function SourceSelectorInline(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceSelectorInlineContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorInline.tsx",
    lineNumber: 58,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorInline.tsx",
    lineNumber: 57,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorInline, "SourceSelectorInline");
function SourceSelectorInlineContent({ contextId, defaultMode = "search", skipSaveOnSubmit = false }) {
  const state = useSelection(contextId, defaultMode);
  const rootReference = useRef(null);
  useUnsavedChangesGuard(rootReference, state, !skipSaveOnSubmit);
  return /* @__PURE__ */ jsxDEV("div", { ref: rootReference, className: "local_ai_content-source-selector-inline border rounded", children: /* @__PURE__ */ jsxDEV(
    SelectorPanel,
    {
      state,
      cancelAction: {
        identifier: "selector_discard",
        component: COMPONENT,
        requiresChanges: true,
        onClick() {
          void confirmUnsavedChanges({ canSave: false }).then((decision) => {
            if (decision === "discard") {
              state.reset();
            }
            return decision;
          });
        }
      }
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/SourceSelectorInline.tsx",
      lineNumber: 78,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorInline.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorInlineContent, "SourceSelectorInlineContent");
export {
  SourceSelectorInline as default
};
//# sourceMappingURL=SourceSelectorInline.dev.js.map
