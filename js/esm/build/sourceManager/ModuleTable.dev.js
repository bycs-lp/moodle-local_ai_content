var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Table of the course activities in the source management, grouped by course section.
 *
 * @module     local_ai_content/sourceManager/ModuleTable
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { Fragment } from "react";
import { SectionToggle, SourceLabel } from "../SourceUi";
import { COMPONENT } from "../strings";
import {
  PreviewButton,
  RowCheckbox,
  SelectAllCheckbox,
  SourceGroupCard,
  TableHeader
} from "./Controls";
import {
  ID_PREFIX,
  TABLE_CLASSES,
  TABLE_CONTAINER_CLASSES
} from "./helpers";
import { SharingCells } from "./SharingStatus";
import MoodleString from "@moodle/lms/core/String";
function ModuleRow({ row, selected, actions, onSelect }) {
  const checkboxId = `${ID_PREFIX}-module-select-${row.cmId}`;
  return /* @__PURE__ */ jsxDEV("tr", { children: [
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      RowCheckbox,
      {
        id: checkboxId,
        name: row.name,
        checked: selected,
        disabled: actions.disabled,
        onChange: onSelect
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
        lineNumber: 59,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 58,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      SourceLabel,
      {
        htmlFor: checkboxId,
        iconUrl: row.iconUrl,
        name: row.name,
        details: row.modDisplayName,
        url: row.url
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
        lineNumber: 68,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 67,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      SharingCells,
      {
        id: `${ID_PREFIX}-module-enabled-${row.cmId}`,
        name: row.name,
        enabled: row.enabled,
        readable: row.readable,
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
        fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
        lineNumber: 76,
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
        fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
        lineNumber: 92,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 91,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
    lineNumber: 57,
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
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 125,
      columnNumber: 9
    },
    this
  ), "renderRow");
  return /* @__PURE__ */ jsxDEV(SourceGroupCard, { titleIdentifier: "selector_courseactivities", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_activitieshint", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 139,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 138,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: TABLE_CONTAINER_CLASSES, children: /* @__PURE__ */ jsxDEV("table", { className: TABLE_CLASSES, children: [
      /* @__PURE__ */ jsxDEV(
        TableHeader,
        {
          firstColumnIdentifier: "manager_column_activity",
          checkbox: /* @__PURE__ */ jsxDEV(
            SelectAllCheckbox,
            {
              id: `${ID_PREFIX}-module-select-all`,
              ids: visibleModules.map((row) => row.cmId),
              selected,
              disabled: actions.disabled,
              onChange: onSelect
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
              lineNumber: 146,
              columnNumber: 29
            },
            this
          )
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
          lineNumber: 143,
          columnNumber: 21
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
                  id: `${ID_PREFIX}-module-select-section-${section.id}`,
                  ids: rows.map((row) => row.cmId),
                  selected,
                  disabled: actions.disabled,
                  label: section.name,
                  onChange: onSelect
                },
                void 0,
                false,
                {
                  fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
                  lineNumber: 163,
                  columnNumber: 45
                },
                this
              ) }, void 0, false, {
                fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
                lineNumber: 162,
                columnNumber: 41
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
                  fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
                  lineNumber: 173,
                  columnNumber: 45
                },
                this
              ) }, void 0, false, {
                fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
                lineNumber: 172,
                columnNumber: 41
              }, this)
            ] }, void 0, true, {
              fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
              lineNumber: 161,
              columnNumber: 37
            }, this),
            isExpanded && rows.map((row) => renderRow(row))
          ] }, section.id, true, {
            fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
            lineNumber: 160,
            columnNumber: 33
          }, this);
        }),
        modules.length === 0 && /* @__PURE__ */ jsxDEV("tr", { children: /* @__PURE__ */ jsxDEV("td", { colSpan: 6, className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_noactivities", component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
          lineNumber: 189,
          columnNumber: 37
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
          lineNumber: 188,
          columnNumber: 33
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
          lineNumber: 187,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
        lineNumber: 155,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 142,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
      lineNumber: 141,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/ModuleTable.tsx",
    lineNumber: 137,
    columnNumber: 9
  }, this);
}
__name(ModuleTable, "ModuleTable");
export {
  ModuleTable
};
//# sourceMappingURL=ModuleTable.dev.js.map
