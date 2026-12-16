var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The source selector of the form element local_ai_content\form\source_selector_element.
 *
 * The selector saves nothing: it writes the edited selection as JSON into the hidden input of the form element, the form
 * validates it and saves it when it is processed.
 *
 * @module     local_ai_content/SourceSelectorField
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useState } from "react";
import { serializeSelection } from "./sourceSelector/helpers";
import { SelectorPanel } from "./sourceSelector/SelectorPanel";
import { useSelectionEditor } from "./sourceSelector/useSelectionEditor";
import { StringsProvider } from "./strings";
function SourceSelectorField(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(FieldSelector, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorField.tsx",
    lineNumber: 56,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorField.tsx",
    lineNumber: 55,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorField, "SourceSelectorField");
function FieldSelector({ contextId, defaultMode, inputId, initialSelection }) {
  const [initial] = useState(() => new Map(initialSelection.map((source) => [source.id, source.mode])));
  const editor = useSelectionEditor(contextId, defaultMode, initial);
  const { loading, selection } = editor;
  useEffect(() => {
    if (loading) {
      return;
    }
    const input = document.querySelector(`#${CSS.escape(inputId)}`);
    const value = serializeSelection(selection);
    if (input.value === value) {
      return;
    }
    input.value = value;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, [inputId, loading, selection]);
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-embedded border rounded", children: /* @__PURE__ */ jsxDEV(SelectorPanel, { editor }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorField.tsx",
    lineNumber: 92,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorField.tsx",
    lineNumber: 91,
    columnNumber: 9
  }, this);
}
__name(FieldSelector, "FieldSelector");
export {
  SourceSelectorField as default
};
//# sourceMappingURL=SourceSelectorField.dev.js.map
