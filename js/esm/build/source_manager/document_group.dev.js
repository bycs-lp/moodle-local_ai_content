var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Table of the course or global documents in the source management.
 *
 * @module     local_ai_content/source_manager/document_group
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { SourceLabel } from "../source_ui";
import { COMPONENT } from "../strings";
import {
  CreateDocumentButton,
  DocumentActionButton,
  GroupHeader,
  PreviewButton,
  RowCheckbox,
  SelectAllCheckbox,
  TableHeader
} from "./controls";
import {
  ID_PREFIX,
  TABLE_CLASSES
} from "./helpers";
import { SharingCells } from "./sharing_status";
import MoodleString from "@moodle/lms/core/String";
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
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 62,
        columnNumber: 21
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 60,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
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
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 72,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 71,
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
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 79,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV("div", { className: "d-flex gap-1", children: [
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
          fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
          lineNumber: 95,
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
            fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
            lineNumber: 104,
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
            fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
            lineNumber: 112,
            columnNumber: 29
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 103,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 94,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 93,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
    lineNumber: 59,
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
  return /* @__PURE__ */ jsxDEV("section", { className: "mb-4", children: [
    /* @__PURE__ */ jsxDEV(GroupHeader, { titleIdentifier, children: canCreate && /* @__PURE__ */ jsxDEV(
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
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 154,
        columnNumber: 21
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 152,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: hintIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 163,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 162,
      columnNumber: 13
    }, this),
    rows.length === 0 && /* @__PURE__ */ jsxDEV("div", { className: "text-muted small mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: emptyIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 166,
      columnNumber: 56
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 166,
      columnNumber: 17
    }, this),
    rows.length > 0 && /* @__PURE__ */ jsxDEV("table", { className: TABLE_CLASSES, children: [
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
              fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
              lineNumber: 173,
              columnNumber: 29
            },
            this
          )
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
          lineNumber: 170,
          columnNumber: 21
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
          fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
          lineNumber: 184,
          columnNumber: 29
        },
        this
      )) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
        lineNumber: 182,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
      lineNumber: 169,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/document_group.tsx",
    lineNumber: 151,
    columnNumber: 9
  }, this);
}
__name(DocumentGroup, "DocumentGroup");
export {
  DocumentGroup
};
//# sourceMappingURL=document_group.dev.js.map
