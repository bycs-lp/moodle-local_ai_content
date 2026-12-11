var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Table of the course or global documents in the source management.
 *
 * @module     local_ai_content/sourceManager/DocumentGroup
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use } from "react";
import { Link } from "@moodlehq/design-system";
import { SourceLabel } from "../SourceUi";
import { COMPONENT, pluginString } from "../strings";
import {
  CreateDocumentButton,
  DocumentActionButton,
  PreviewButton,
  RowCheckbox,
  SelectAllCheckbox,
  SourceGroupCard,
  TableHeader
} from "./Controls";
import {
  ID_PREFIX,
  TABLE_CLASSES
} from "./helpers";
import { SharingCells } from "./SharingStatus";
import MoodleString from "@moodle/lms/core/String";
function DocumentFileLink({ name, url }) {
  return /* @__PURE__ */ jsxDEV("div", { className: "small", children: /* @__PURE__ */ jsxDEV(
    Link,
    {
      href: url,
      label: name,
      "aria-label": use(pluginString("manager_documentfile_download", name)),
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-download", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 58,
        columnNumber: 28
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 54,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
    lineNumber: 53,
    columnNumber: 9
  }, this);
}
__name(DocumentFileLink, "DocumentFileLink");
function DocumentRow({ row, selected, actions, onSelect, onEdit, onDelete }) {
  const checkboxId = `${ID_PREFIX}-document-select-${row.id}`;
  return /* @__PURE__ */ jsxDEV("tr", { children: [
    /* @__PURE__ */ jsxDEV("td", { children: row.canEdit && /* @__PURE__ */ jsxDEV(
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
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 80,
        columnNumber: 21
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 78,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: [
      /* @__PURE__ */ jsxDEV(
        SourceLabel,
        {
          htmlFor: row.canEdit ? checkboxId : void 0,
          iconUrl: "",
          name: row.name,
          details: row.description
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
          lineNumber: 90,
          columnNumber: 17
        },
        this
      ),
      row.fileName !== null && row.fileUrl !== null && /* @__PURE__ */ jsxDEV(DocumentFileLink, { name: row.fileName, url: row.fileUrl }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 97,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 89,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      SharingCells,
      {
        id: `${ID_PREFIX}-document-enabled-${row.id}`,
        name: row.name,
        enabled: row.enabled,
        state: row.indexState,
        indexingAvailable: actions.indexingAvailable,
        disabled: actions.disabled || !row.canEdit,
        onToggle: () => {
          actions.onShare([], [row.id], !row.enabled);
        },
        onIndex: () => {
          actions.onIndex([row.id]);
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 100,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("div", { className: "d-flex flex-wrap gap-1", children: [
      /* @__PURE__ */ jsxDEV(
        PreviewButton,
        {
          name: row.name,
          state: row.indexState,
          onClick: () => {
            actions.onPreview(row.name, row.id, row.indexState);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
          lineNumber: 116,
          columnNumber: 21
        },
        this
      ),
      row.canEdit && /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV(
          DocumentActionButton,
          {
            labelIdentifier: "manager_editsource",
            icon: "fa-pencil",
            variant: "outline-secondary",
            name: row.name,
            disabled: actions.disabled,
            onClick: onEdit
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
            lineNumber: 125,
            columnNumber: 29
          },
          this
        ),
        /* @__PURE__ */ jsxDEV(
          DocumentActionButton,
          {
            labelIdentifier: "manager_deletesource",
            icon: "fa-trash",
            variant: "outline-danger",
            name: row.name,
            disabled: actions.disabled,
            onClick: onDelete
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
            lineNumber: 133,
            columnNumber: 29
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 124,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 115,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 114,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(DocumentRow, "DocumentRow");
function DocumentGroup({
  scope,
  titleIdentifier,
  hintIdentifier,
  emptyIdentifier,
  rows,
  canCreate,
  selected,
  actions,
  onSelect,
  onCreate,
  onEdit,
  onDelete
}) {
  const editableIds = rows.filter((row) => row.canEdit).map((row) => row.id);
  return /* @__PURE__ */ jsxDEV(SourceGroupCard, { titleIdentifier, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center gap-2 mb-2", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "small text-muted flex-grow-1", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: hintIdentifier, component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 175,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 174,
        columnNumber: 17
      }, this),
      canCreate && /* @__PURE__ */ jsxDEV(
        CreateDocumentButton,
        {
          disabled: actions.disabled,
          onClick: () => {
            onCreate(scope);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
          lineNumber: 178,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 173,
      columnNumber: 13
    }, this),
    rows.length === 0 && /* @__PURE__ */ jsxDEV("div", { className: "text-muted small mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: emptyIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 187,
      columnNumber: 56
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 187,
      columnNumber: 17
    }, this),
    rows.length > 0 && /* @__PURE__ */ jsxDEV("div", { className: "table-responsive", children: /* @__PURE__ */ jsxDEV("table", { className: TABLE_CLASSES, children: [
      /* @__PURE__ */ jsxDEV(
        TableHeader,
        {
          firstColumnIdentifier: "manager_column_document",
          checkbox: editableIds.length > 0 && /* @__PURE__ */ jsxDEV(
            SelectAllCheckbox,
            {
              id: `${ID_PREFIX}-document-select-all-${scope}`,
              ids: editableIds,
              selected,
              disabled: actions.disabled,
              onChange: onSelect
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
              lineNumber: 195,
              columnNumber: 33
            },
            this
          )
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
          lineNumber: 192,
          columnNumber: 25
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("tbody", { children: rows.map((row) => /* @__PURE__ */ jsxDEV(
        DocumentRow,
        {
          row,
          selected: selected.has(row.id),
          actions,
          onSelect: () => {
            onSelect([row.id], !selected.has(row.id));
          },
          onEdit: () => {
            onEdit(row, scope);
          },
          onDelete: () => {
            onDelete(row);
          }
        },
        row.id,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
          lineNumber: 206,
          columnNumber: 33
        },
        this
      )) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
        lineNumber: 204,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 191,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
      lineNumber: 190,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/DocumentGroup.tsx",
    lineNumber: 172,
    columnNumber: 9
  }, this);
}
__name(DocumentGroup, "DocumentGroup");
export {
  DocumentGroup
};
//# sourceMappingURL=DocumentGroup.dev.js.map
