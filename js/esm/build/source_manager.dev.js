var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Source management of a course: share activities and documents with AI and make them searchable.
 *
 * @module     local_ai_content/source_manager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { NoFilterMatch, SourceFilter } from "./source_ui";
import { COMPONENT, StringsProvider } from "./strings";
import { BulkActions } from "./source_manager/bulk_actions";
import { useDocumentDialog } from "./source_manager/document_dialog";
import { DocumentGroup } from "./source_manager/document_group";
import { canOfferIndexing } from "./source_manager/helpers";
import { ModuleTable } from "./source_manager/module_table";
import { usePreviewDialog } from "./source_manager/preview_dialog";
import { useOverviewFilter } from "./source_manager/use_overview_filter";
import { useRowSelection } from "./source_manager/use_row_selection";
import { useSourceOverview } from "./source_manager/use_source_overview";
import { useStatusAnnouncements } from "./source_manager/use_status_announcements";
import MoodleString from "@moodle/lms/core/String";
function SourceManager(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceManagerContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
    lineNumber: 53,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
    lineNumber: 52,
    columnNumber: 9
  }, this);
}
__name(SourceManager, "SourceManager");
function SourceManagerContent({ contextid }) {
  const overview = useSourceOverview(contextid);
  if (!overview.payload) {
    return overview.error === null ? /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "loading" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 69,
      columnNumber: 43
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 69,
      columnNumber: 15
    }, this) : /* @__PURE__ */ jsxDEV("div", { className: "alert alert-danger", role: "alert", children: overview.error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 70,
      columnNumber: 15
    }, this);
  }
  return /* @__PURE__ */ jsxDEV(SourceManagerPage, { contextid, overview, payload: overview.payload }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
    lineNumber: 73,
    columnNumber: 12
  }, this);
}
__name(SourceManagerContent, "SourceManagerContent");
function SourceManagerPage({ contextid, overview, payload }) {
  const { saving, error } = overview;
  const selection = useRowSelection(payload);
  const { sectionsWithModules, expanded, filtered, changeFilter, toggleSection } = useOverviewFilter(payload);
  const documentDialog = useDocumentDialog(contextid, overview);
  const previewDialog = usePreviewDialog(contextid);
  const statusAnnouncement = useStatusAnnouncements(payload);
  const { modules } = payload;
  const { editableDocuments, selectedRows, indexableSourceIds } = selection;
  const rowActions = {
    disabled: saving,
    indexingAvailable: payload.indexingAvailable,
    onShare(cmIds, documentIds, enabled) {
      void overview.share(cmIds, documentIds, enabled);
    },
    onIndex(sourceIds) {
      void overview.index(sourceIds);
    },
    onPreview: previewDialog.open
  };
  const bulkShare = /* @__PURE__ */ __name(async (enabled) => {
    const changed = await overview.share(
      selection.selectedModules.filter((row) => row.enabled !== enabled).map((row) => row.cmId),
      selection.selectedDocuments.filter((row) => row.enabled !== enabled).map((row) => row.id),
      enabled
    );
    if (changed) {
      selection.clear();
    }
  }, "bulkShare");
  const bulkIndex = /* @__PURE__ */ __name(async () => {
    if (await overview.index(indexableSourceIds)) {
      selection.clear();
    }
  }, "bulkIndex");
  const documentGroupProps = {
    selected: selection.selectedDocumentIds,
    actions: rowActions,
    onSelect: selection.selectDocuments,
    onCreate: documentDialog.openCreate,
    onEdit: documentDialog.openEdit,
    onDelete: documentDialog.confirmDelete
  };
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-manager", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "visually-hidden", role: "status", "aria-live": "polite", "aria-atomic": "true", children: statusAnnouncement }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 136,
      columnNumber: 13
    }, this),
    payload.indexingUnavailableReason !== null && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-info", role: "status", children: /* @__PURE__ */ jsxDEV(
      MoodleString,
      {
        identifier: payload.indexingUnavailableReason === "novecstore" ? "indexingnotavailable_novecstore" : "searchnotavailable",
        component: COMPONENT
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
        lineNumber: 139,
        columnNumber: 21
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 138,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(SourceFilter, { id: "local_ai_content-source-manager-filter", onChange: changeFilter }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 148,
      columnNumber: 13
    }, this),
    filtered.noMatch && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 149,
      columnNumber: 34
    }, this),
    filtered.showModules && /* @__PURE__ */ jsxDEV(
      ModuleTable,
      {
        modules,
        hasSections: sectionsWithModules.length > 0,
        visibleModules: filtered.visibleModules,
        visibleSections: filtered.visibleSections,
        expanded,
        selected: selection.selectedCmIds,
        actions: rowActions,
        onSelect: selection.selectModules,
        onToggleSection: toggleSection
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
        lineNumber: 152,
        columnNumber: 17
      },
      this
    ),
    filtered.showCourseDocuments && /* @__PURE__ */ jsxDEV(
      DocumentGroup,
      {
        scope: "course",
        titleIdentifier: "selector_coursedocuments",
        hintIdentifier: "manager_coursedocumentshint",
        emptyIdentifier: "selector_nocoursedocuments",
        rows: filtered.visibleCourseDocuments,
        canCreate: true,
        ...documentGroupProps
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
        lineNumber: 166,
        columnNumber: 17
      },
      this
    ),
    filtered.showGlobalDocuments && /* @__PURE__ */ jsxDEV(
      DocumentGroup,
      {
        scope: "global",
        titleIdentifier: "selector_globaldocuments",
        hintIdentifier: "manager_globaldocumentshint",
        emptyIdentifier: "selector_noglobaldocuments",
        rows: filtered.visibleGlobalDocuments,
        canCreate: payload.canManageGlobalSources,
        ...documentGroupProps
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
        lineNumber: 177,
        columnNumber: 17
      },
      this
    ),
    error !== null && !documentDialog.isOpen && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-danger", role: "alert", children: error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
      lineNumber: 188,
      columnNumber: 58
    }, this),
    selectedRows.length > 0 && /* @__PURE__ */ jsxDEV(
      BulkActions,
      {
        count: selectedRows.length,
        total: modules.length + editableDocuments.length,
        shareCount: selectedRows.filter((row) => !row.enabled).length,
        stopSharingCount: selectedRows.filter((row) => row.enabled).length,
        indexCount: indexableSourceIds.length,
        showIndex: [...modules, ...editableDocuments].some((row) => row.enabled && canOfferIndexing(row.indexState, payload.indexingAvailable)),
        disabled: saving,
        onShare: () => {
          void bulkShare(true);
        },
        onStopSharing: () => {
          void bulkShare(false);
        },
        onIndex: () => {
          void bulkIndex();
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
        lineNumber: 191,
        columnNumber: 17
      },
      this
    ),
    documentDialog.portal,
    previewDialog.portal
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager.tsx",
    lineNumber: 135,
    columnNumber: 9
  }, this);
}
__name(SourceManagerPage, "SourceManagerPage");
export {
  SourceManager as default
};
//# sourceMappingURL=source_manager.dev.js.map
