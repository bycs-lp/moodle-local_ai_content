var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Table of the course activities in the source management, grouped by course section.
 *
 * @module     local_ai_content/source_manager/module_table
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { Fragment } from "react";
import { SectionToggle, SourceLabel } from "../source_ui";
import { COMPONENT } from "../strings";
import {
  GroupHeader,
  PreviewButton,
  RowCheckbox,
  SelectAllCheckbox,
  TableHeader
} from "./controls";
import { TABLE_CLASSES } from "./helpers";
import { SharingCells } from "./sharing_status";
import MoodleString from "@moodle/lms/core/String";
function ModuleRow({ row, selected, actions, onSelect }) {
  return /* @__PURE__ */ jsxDEV("tr", { children: [
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      RowCheckbox,
      {
        id: `module-select-${row.cmId}`,
        name: row.name,
        checked: selected,
        disabled: actions.disabled,
        onChange: onSelect
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
        lineNumber: 52,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 51,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      SourceLabel,
      {
        htmlFor: `module-select-${row.cmId}`,
        iconUrl: row.iconUrl,
        name: row.name,
        details: row.modDisplayName,
        url: row.url
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
        lineNumber: 61,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 60,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      SharingCells,
      {
        id: `module-enabled-${row.cmId}`,
        name: row.name,
        enabled: row.enabled,
        state: row.indexState,
        indexingAvailable: actions.indexingAvailable,
        disabled: actions.disabled,
        onToggle: () => {
          actions.onShare([row.cmId], [], !row.enabled);
        },
        onIndex: () => {
          actions.onIndex([row.sourceId]);
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
        lineNumber: 69,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      PreviewButton,
      {
        name: row.name,
        state: row.indexState,
        onClick: () => {
          actions.onPreview(row.name, row.sourceId, row.indexState);
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
        lineNumber: 84,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 83,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
    lineNumber: 50,
    columnNumber: 9
  }, this);
}
__name(ModuleRow, "ModuleRow");
function ModuleTable({
  modules,
  hasSections,
  visibleModules,
  visibleSections,
  expanded,
  selected,
  actions,
  onSelect,
  onToggleSection
}) {
  const renderRow = /* @__PURE__ */ __name((row) => /* @__PURE__ */ jsxDEV(
    ModuleRow,
    {
      row,
      selected: selected.has(row.cmId),
      actions,
      onSelect: () => {
        onSelect([row.cmId], !selected.has(row.cmId));
      }
    },
    row.cmId,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 117,
      columnNumber: 9
    },
    this
  ), "renderRow");
  return /* @__PURE__ */ jsxDEV("section", { className: "mb-4", children: [
    /* @__PURE__ */ jsxDEV(GroupHeader, { titleIdentifier: "selector_courseactivities" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 130,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_activitieshint", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 132,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 131,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("table", { className: TABLE_CLASSES, children: [
      /* @__PURE__ */ jsxDEV(
        TableHeader,
        {
          firstColumnIdentifier: "manager_column_activity",
          withActions: true,
          checkbox: /* @__PURE__ */ jsxDEV(
            SelectAllCheckbox,
            {
              id: "module-select-all",
              ids: visibleModules.map((row) => row.cmId),
              selected,
              disabled: actions.disabled,
              onChange: onSelect
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
              lineNumber: 139,
              columnNumber: 25
            },
            this
          )
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
          lineNumber: 135,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("tbody", { children: [
        !hasSections && visibleModules.map((row) => renderRow(row)),
        visibleSections.map(({ section, rows }) => {
          const isExpanded = expanded.has(section.id);
          return /* @__PURE__ */ jsxDEV(Fragment, { children: [
            /* @__PURE__ */ jsxDEV("tr", { className: "border-top", children: [
              /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
                SelectAllCheckbox,
                {
                  id: `module-select-section-${section.id}`,
                  ids: rows.map((row) => row.cmId),
                  selected,
                  disabled: actions.disabled,
                  label: section.name,
                  onChange: onSelect
                },
                void 0,
                false,
                {
                  fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
                  lineNumber: 156,
                  columnNumber: 41
                },
                this
              ) }, void 0, false, {
                fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
                lineNumber: 155,
                columnNumber: 37
              }, this),
              /* @__PURE__ */ jsxDEV("td", { colSpan: 5, children: /* @__PURE__ */ jsxDEV(
                SectionToggle,
                {
                  name: section.name,
                  expanded: isExpanded,
                  onToggle: () => {
                    onToggleSection(section.id);
                  }
                },
                void 0,
                false,
                {
                  fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
                  lineNumber: 166,
                  columnNumber: 41
                },
                this
              ) }, void 0, false, {
                fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
                lineNumber: 165,
                columnNumber: 37
              }, this)
            ] }, void 0, true, {
              fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
              lineNumber: 154,
              columnNumber: 33
            }, this),
            isExpanded && rows.map((row) => renderRow(row))
          ] }, section.id, true, {
            fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
            lineNumber: 153,
            columnNumber: 29
          }, this);
        }),
        modules.length === 0 && /* @__PURE__ */ jsxDEV("tr", { children: /* @__PURE__ */ jsxDEV("td", { colSpan: 6, className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_noactivities", component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
          lineNumber: 182,
          columnNumber: 33
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
          lineNumber: 181,
          columnNumber: 29
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
          lineNumber: 180,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
        lineNumber: 148,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
      lineNumber: 134,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/module_table.tsx",
    lineNumber: 129,
    columnNumber: 9
  }, this);
}
__name(ModuleTable, "ModuleTable");
export {
  ModuleTable
};
//# sourceMappingURL=module_table.dev.js.map
