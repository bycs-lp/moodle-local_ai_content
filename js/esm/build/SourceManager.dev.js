var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Source management of a course: share activities and documents with AI and make them searchable.
 *
 * @module     local_ai_content/SourceManager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useId } from "react";
import { NoFilterMatch, SourceFilter } from "./SourceUi";
import { COMPONENT, StringsProvider } from "./strings";
import { BulkActions } from "./sourceManager/BulkActions";
import { useDocumentDialog } from "./sourceManager/useDocumentDialog";
import { DocumentGroup } from "./sourceManager/DocumentGroup";
import { canOfferIndexing } from "./sourceManager/helpers";
import { ModuleTable } from "./sourceManager/ModuleTable";
import { usePreviewDialog } from "./sourceManager/usePreviewDialog";
import { useOverviewFilter } from "./sourceManager/useOverviewFilter";
import { useRowSelection } from "./sourceManager/useRowSelection";
import { useSourceOverview } from "./sourceManager/useSourceOverview";
import { useStatusAnnouncements } from "./sourceManager/useStatusAnnouncements";
import MoodleString from "@moodle/lms/core/String";
function SourceManager(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceManagerContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
    lineNumber: 60,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
    lineNumber: 59,
    columnNumber: 9
  }, this);
}
__name(SourceManager, "SourceManager");
function SourceManagerContent({ contextId, embedded = false }) {
  const overview = useSourceOverview(contextId);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    !embedded && /* @__PURE__ */ jsxDEV("p", { children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "managesources_intro", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 76,
      columnNumber: 30
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 76,
      columnNumber: 27
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "alert alert-info", role: "note", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "managesources_personaldatainfo", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 79,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 78,
      columnNumber: 13
    }, this),
    overview.payload ? /* @__PURE__ */ jsxDEV(SourceManagerPage, { contextId, overview, payload: overview.payload }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 82,
      columnNumber: 19
    }, this) : overview.error === null ? /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "loading" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 84,
      columnNumber: 51
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 84,
      columnNumber: 23
    }, this) : /* @__PURE__ */ jsxDEV("div", { className: "alert alert-danger", role: "alert", children: overview.error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 85,
      columnNumber: 23
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
    lineNumber: 75,
    columnNumber: 9
  }, this);
}
__name(SourceManagerContent, "SourceManagerContent");
function SourceManagerPage({ contextId, overview, payload }) {
  const { saving } = overview;
  const selection = useRowSelection(payload);
  const { sectionsWithModules, expanded, filtered, changeFilter, toggleSection } = useOverviewFilter(payload);
  const documentDialog = useDocumentDialog(contextId, overview);
  const previewDialog = usePreviewDialog(contextId);
  const statusAnnouncement = useStatusAnnouncements(payload);
  const filterId = useId();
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
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 152,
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
        fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
        lineNumber: 155,
        columnNumber: 21
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 154,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(SourceFilter, { id: filterId, onChange: changeFilter }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 164,
      columnNumber: 13
    }, this),
    filtered.noMatch && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
      lineNumber: 165,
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
        fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
        lineNumber: 168,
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
        fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
        lineNumber: 182,
        columnNumber: 17
      },
      this
    ),
    (payload.canUseGlobalSources || payload.canManageGlobalSources) && filtered.showGlobalDocuments && /* @__PURE__ */ jsxDEV(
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
        fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
        lineNumber: 193,
        columnNumber: 17
      },
      this
    ),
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
        fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
        lineNumber: 205,
        columnNumber: 17
      },
      this
    ),
    documentDialog.portal,
    previewDialog.portal
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/SourceManager.tsx",
    lineNumber: 151,
    columnNumber: 9
  }, this);
}
__name(SourceManagerPage, "SourceManagerPage");
export {
  SourceManager as default
};
//# sourceMappingURL=SourceManager.dev.js.map
