var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Small controls of the source management: checkboxes, table and group headers, buttons.
 *
 * @module     local_ai_content/source_manager/controls
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use } from "react";
import { Button, Checkbox } from "@moodlehq/design-system";
import { COMPONENT, pluginString } from "../strings";
import { countSelected, isSearchable } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
function SelectAllCheckbox({ id, ids, selected, disabled, label, onChange }) {
  const count = countSelected(ids, selected);
  const labelText = use(label === void 0 ? pluginString("selectall") : pluginString("selector_selectgroup", label));
  return /* @__PURE__ */ jsxDEV(
    Checkbox,
    {
      id,
      checked: count > 0 && count === ids.length,
      indeterminate: count > 0 && count < ids.length,
      disabled: disabled || ids.length === 0,
      onChange: () => {
        onChange(ids, count !== ids.length);
      },
      hideLabel: true,
      label: labelText
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 47,
      columnNumber: 9
    },
    this
  );
}
__name(SelectAllCheckbox, "SelectAllCheckbox");
function RowCheckbox({ id, name, checked, disabled, onChange }) {
  return /* @__PURE__ */ jsxDEV(
    Checkbox,
    {
      id,
      checked,
      disabled,
      onChange,
      hideLabel: true,
      label: use(pluginString("selectsource", name))
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 72,
      columnNumber: 9
    },
    this
  );
}
__name(RowCheckbox, "RowCheckbox");
function TableHeader({ checkbox, firstColumnIdentifier, withActions }) {
  return /* @__PURE__ */ jsxDEV("thead", { children: /* @__PURE__ */ jsxDEV("tr", { className: "border-bottom", children: [
    /* @__PURE__ */ jsxDEV("th", { children: checkbox }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 94,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: firstColumnIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 95,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 95,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_column_shared", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 96,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 96,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "status" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 97,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 97,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_column_lastindexed", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 98,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 98,
      columnNumber: 17
    }, this),
    withActions ? /* @__PURE__ */ jsxDEV("th", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "actions" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 100,
      columnNumber: 36
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 100,
      columnNumber: 32
    }, this) : /* @__PURE__ */ jsxDEV("td", {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 100,
      columnNumber: 81
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
    lineNumber: 93,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
    lineNumber: 92,
    columnNumber: 9
  }, this);
}
__name(TableHeader, "TableHeader");
function GroupHeader({ titleIdentifier, children }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center gap-2 pb-1 mb-2 border-bottom", children: [
    /* @__PURE__ */ jsxDEV("h5", { className: "mb-0 flex-grow-1", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: titleIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 115,
      columnNumber: 46
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 115,
      columnNumber: 13
    }, this),
    children
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
    lineNumber: 114,
    columnNumber: 9
  }, this);
}
__name(GroupHeader, "GroupHeader");
function CreateDocumentButton({ disabled, onClick }) {
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      variant: "outline-secondary",
      disabled,
      onClick,
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-plus", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
        lineNumber: 130,
        columnNumber: 24
      }, this),
      label: use(pluginString("manager_createdocument"))
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 126,
      columnNumber: 9
    },
    this
  );
}
__name(CreateDocumentButton, "CreateDocumentButton");
function DocumentActionButton({ labelIdentifier, icon, variant, name, disabled, onClick }) {
  const label = use(pluginString(labelIdentifier, name));
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      variant,
      disabled,
      onClick,
      "aria-label": label,
      title: label,
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${icon} m-0`, "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
        lineNumber: 155,
        columnNumber: 24
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 149,
      columnNumber: 9
    },
    this
  );
}
__name(DocumentActionButton, "DocumentActionButton");
function PreviewButton({ name, state, onClick }) {
  const label = use(pluginString("preview_show", name));
  const notSearchableLabel = use(pluginString("preview_notsearchable"));
  const searchable = isSearchable(state);
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      variant: "outline-secondary",
      disabled: !searchable,
      onClick,
      "aria-label": label,
      title: searchable ? label : notSearchableLabel,
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-magnifying-glass m-0", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
        lineNumber: 174,
        columnNumber: 24
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/controls.tsx",
      lineNumber: 168,
      columnNumber: 9
    },
    this
  );
}
__name(PreviewButton, "PreviewButton");
export {
  CreateDocumentButton,
  DocumentActionButton,
  GroupHeader,
  PreviewButton,
  RowCheckbox,
  SelectAllCheckbox,
  TableHeader
};
//# sourceMappingURL=controls.dev.js.map
