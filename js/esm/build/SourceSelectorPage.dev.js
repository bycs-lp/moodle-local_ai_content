var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The source selector of a context embedded into a page, saving the selection via the REST API with its own buttons.
 *
 * Mount it with the renderer method source_selector_page() of local_ai_content. Forms use the form element
 * local_ai_content\form\source_selector_element instead.
 *
 * @module     local_ai_content/SourceSelectorPage
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { StringButton } from "./sourceSelector/Common";
import { confirmUnsavedChanges } from "./sourceSelector/confirmUnsavedChanges";
import { SaveActions } from "./sourceSelector/SaveActions";
import { SelectorPanel } from "./sourceSelector/SelectorPanel";
import { useBeforeUnloadWarning } from "./sourceSelector/useBeforeUnloadWarning";
import { useSavedSelection } from "./sourceSelector/useSavedSelection";
import { StringsProvider } from "./strings";
function SourceSelectorPage(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(PageSelector, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
    lineNumber: 54,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
    lineNumber: 53,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorPage, "SourceSelectorPage");
function PageSelector({ contextId, defaultMode = "search" }) {
  const { editor, saving, save } = useSavedSelection(contextId, defaultMode);
  useBeforeUnloadWarning(editor.changed);
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-embedded border rounded", children: /* @__PURE__ */ jsxDEV(
    SelectorPanel,
    {
      editor,
      locked: saving,
      actions: /* @__PURE__ */ jsxDEV(
        SaveActions,
        {
          saving,
          changed: editor.changed,
          cancelButton: /* @__PURE__ */ jsxDEV(
            StringButton,
            {
              variant: "secondary",
              identifier: "selector_discard",
              disabled: saving || !editor.changed,
              onClick: () => {
                void confirmUnsavedChanges({ canSave: false }).then((decision) => {
                  if (decision === "discard") {
                    editor.reset();
                  }
                  return decision;
                });
              }
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
              lineNumber: 80,
              columnNumber: 29
            },
            this
          ),
          onSave: () => {
            void save();
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
          lineNumber: 76,
          columnNumber: 21
        },
        this
      )
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
      lineNumber: 72,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorPage.tsx",
    lineNumber: 71,
    columnNumber: 9
  }, this);
}
__name(PageSelector, "PageSelector");
export {
  SourceSelectorPage as default
};
//# sourceMappingURL=SourceSelectorPage.dev.js.map
