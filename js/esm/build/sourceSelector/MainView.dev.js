var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Main view of the source selector listing the selectable sources of the context.
 *
 * @module     local_ai_content/sourceSelector/MainView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { NoFilterMatch, SourceFilter } from "../SourceUi";
import { COMPONENT } from "../strings";
import {
  ModeHelp,
  SelectorError,
  StringButton,
  TotalWarning
} from "./Common";
import { hasNoFilterMatch, selectorElementId } from "./helpers";
import { SourceGroup } from "./SourceGroup";
import { SourceView } from "./SourceView";
import MoodleString from "@moodle/lms/core/String";
function NoSourcesHint({ hasSources, canManageSources }) {
  if (hasSources) {
    return null;
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "alert alert-info small py-2", role: "status", children: /* @__PURE__ */ jsxDEV(
    MoodleString,
    {
      identifier: canManageSources ? "selector_nosources_manage" : "selector_nosources",
      component: COMPONENT
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 54,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
    lineNumber: 53,
    columnNumber: 9
  }, this);
}
__name(NoSourcesHint, "NoSourcesHint");
function MainView({
  state,
  filter,
  onFilterChange,
  onAddSource,
  onPreviewDocument
}) {
  const { contextId, sources, externalSources, listedSources, selection, saving } = state;
  const { canSelect, courseActivities, courseSections, courseDocuments, globalDocuments } = sources;
  if (!canSelect) {
    return /* @__PURE__ */ jsxDEV(
      SourceView,
      {
        sources: listedSources.filter((source) => selection.has(source.id)),
        error: state.error,
        onPreviewDocument
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 88,
        columnNumber: 13
      },
      this
    );
  }
  const hasOutdatedSources = listedSources.some((source) => source.outdated);
  const fullLength = listedSources.filter((source) => selection.get(source.id) === "full").reduce((sum, source) => sum + (source.contentLength ?? 0), 0);
  const rowContext = /* @__PURE__ */ __name((idPrefix, onRemove) => ({
    idPrefix: selectorElementId(contextId, idPrefix),
    selection,
    // The edits are stored as they are when saving, so they are locked until the save has finished.
    readOnly: saving,
    warnChars: sources.fullContentWarnChars,
    onToggle: state.toggle,
    onModeChange: state.changeMode,
    onRemove,
    onToggleAll: state.toggleAll
  }), "rowContext");
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "mb-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_intro", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 115,
      columnNumber: 33
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 115,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(NoSourcesHint, { hasSources: listedSources.length > 0, canManageSources: sources.canManageSources }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 116,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(ModeHelp, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 117,
      columnNumber: 13
    }, this),
    hasOutdatedSources && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning small py-2", role: "status", children: [
      /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-exclamation-triangle me-1", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 120,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "sourceoutdated_desc", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 121,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 119,
      columnNumber: 17
    }, this),
    sources.fullContentTotalWarnChars > 0 && fullLength > sources.fullContentTotalWarnChars && /* @__PURE__ */ jsxDEV(TotalWarning, { length: fullLength }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 125,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(
      SourceFilter,
      {
        id: selectorElementId(contextId, "filter"),
        initialQuery: filter,
        onChange: onFilterChange
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 127,
        columnNumber: 13
      },
      this
    ),
    hasNoFilterMatch(filter, [
      { sources: courseActivities, sections: courseSections },
      { sources: courseDocuments },
      { sources: globalDocuments },
      { sources: externalSources }
    ]) && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 137,
      columnNumber: 19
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
        lineNumber: 138,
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
        lineNumber: 146,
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
        lineNumber: 154,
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
        actions: /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "outline-secondary",
            identifier: "selector_addsource",
            startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-plus", "aria-hidden": "true" }, void 0, false, {
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
              lineNumber: 172,
              columnNumber: 36
            }, this),
            onClick: onAddSource,
            disabled: saving
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
            lineNumber: 169,
            columnNumber: 21
          },
          this
        )
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
        lineNumber: 162,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(SelectorError, { error: state.error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
      lineNumber: 179,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/MainView.tsx",
    lineNumber: 114,
    columnNumber: 9
  }, this);
}
__name(MainView, "MainView");
export {
  MainView
};
//# sourceMappingURL=MainView.dev.js.map
