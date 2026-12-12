var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Main view of the source selector listing the selectable sources of the context.
 *
 * @module     local_ai_content/sourceSelector/MainView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { isFiltering, NoFilterMatch, SourceFilter } from "../SourceUi";
import { COMPONENT } from "../strings";
import {
  ModeHelp,
  SelectorError,
  StringButton,
  TotalWarning
} from "./Common";
import { filterSources } from "./helpers";
import { SourceGroup } from "./SourceGroup";
import MoodleString from "@moodle/lms/core/String";
function MainView({ contextId, state, filter, onFilterChange, onAddSource, onSave, onClose }) {
  const { sources, externalSources, listedSources, selection, saving } = state;
  const { canSelect, courseActivities, courseSections, courseDocuments, globalDocuments } = sources;
  const hasOutdatedSources = listedSources.some((source) => source.outdated);
  const fullLength = listedSources.filter((source) => selection.get(source.id) === "full").reduce((sum, source) => sum + (source.contentLength ?? 0), 0);
  const rowContext = /* @__PURE__ */ __name((idPrefix, onRemove) => ({
    idPrefix: `local_ai_content-source-selector-${contextId}-${idPrefix}`,
    selection,
    // The edits are stored as they are when saving, so they are locked until the save has finished.
    readOnly: !canSelect || saving,
    warnChars: sources.fullContentWarnChars,
    onToggle: state.toggle,
    onModeChange: state.changeMode,
    onRemove,
    onToggleAll: state.toggleAll
  }), "rowContext");
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_intro", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 78,
      columnNumber: 33
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 78,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(ModeHelp, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 79,
      columnNumber: 13
    }, this),
    !canSelect && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-info small py-2", role: "status", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_readonly", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 82,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 81,
      columnNumber: 17
    }, this),
    hasOutdatedSources && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning small py-2", role: "status", children: [
      /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-exclamation-triangle me-1", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 87,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "sourceoutdated_desc", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 88,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 86,
      columnNumber: 17
    }, this),
    sources.fullContentTotalWarnChars > 0 && fullLength > sources.fullContentTotalWarnChars && /* @__PURE__ */ jsxDEV(TotalWarning, { length: fullLength }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 92,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(
      SourceFilter,
      {
        id: `local_ai_content-source-selector-${contextId}-filter`,
        initialQuery: filter,
        onChange: onFilterChange
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 94,
        columnNumber: 13
      },
      this
    ),
    isFiltering(filter) && [
      filterSources(filter, courseActivities, courseSections),
      filterSources(filter, courseDocuments),
      filterSources(filter, globalDocuments),
      filterSources(filter, externalSources)
    ].every((result) => result.visible.length === 0) && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 104,
      columnNumber: 63
    }, this),
    /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_courseactivities",
        emptyIdentifier: "selector_nocourseactivities",
        sources: courseActivities,
        sections: courseSections,
        filter,
        context: rowContext("activities")
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 105,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_coursedocuments",
        emptyIdentifier: "selector_nocoursedocuments",
        sources: courseDocuments,
        filter,
        context: rowContext("documents")
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 113,
        columnNumber: 13
      },
      this
    ),
    sources.canUseGlobalSources && /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_globaldocuments",
        emptyIdentifier: "selector_noglobaldocuments",
        sources: globalDocuments,
        filter,
        context: rowContext("global")
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 121,
        columnNumber: 17
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_externalsources",
        emptyIdentifier: "selector_noexternalsources",
        sources: externalSources,
        filter,
        context: rowContext("external", state.removeExternal),
        actions: canSelect && /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "outline-secondary",
            identifier: "selector_addsource",
            startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-plus", "aria-hidden": "true" }, void 0, false, {
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
              lineNumber: 139,
              columnNumber: 36
            }, this),
            onClick: onAddSource,
            disabled: saving
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
            lineNumber: 136,
            columnNumber: 21
          },
          this
        )
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 129,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(SelectorError, { error: state.error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 146,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-actions bg-body border-top mt-3 pt-3 d-flex justify-content-end align-items-center gap-2", children: [
      saving && /* @__PURE__ */ jsxDEV("span", { className: "text-muted small me-auto", role: "status", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_saving", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 152,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 151,
        columnNumber: 21
      }, this),
      canSelect && /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "secondary",
            identifier: "cancel",
            component: "core",
            onClick: onClose,
            disabled: saving
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
            lineNumber: 157,
            columnNumber: 25
          },
          this
        ),
        /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "primary",
            identifier: "savechanges",
            component: "core",
            onClick: onSave,
            disabled: saving || !state.changed
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
            lineNumber: 164,
            columnNumber: 25
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 156,
        columnNumber: 21
      }, this),
      !canSelect && /* @__PURE__ */ jsxDEV(StringButton, { variant: "secondary", identifier: "closebuttontitle", component: "core", onClick: onClose }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 174,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 148,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(MainView, "MainView");
export {
  MainView
};
//# sourceMappingURL=MainView.dev.js.map
