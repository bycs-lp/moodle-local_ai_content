var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Views of the source selector adding sources of another course: choose the course, then its sources.
 *
 * @module     local_ai_content/source_selector/import_flow
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { getImportableSources } from "../api/selection";
import { isFiltering, NoFilterMatch, SourceFilter } from "../source_ui";
import { COMPONENT } from "../strings";
import { CourseAutocomplete } from "./course_autocomplete";
import { SelectorError, StringButton } from "./common";
import {
  chooseMode,
  filterSources
} from "./helpers";
import { SourceGroup } from "./source_group";
import MoodleString from "@moodle/lms/core/String";
function ImportFlow({ contextId, state, defaultMode, onClose }) {
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [importable, setImportable] = useState(null);
  const [staged, setStaged] = useState(/* @__PURE__ */ new Map());
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const { saving, error } = state;
  const toggleStaged = /* @__PURE__ */ __name((sources, select) => {
    setStaged((previous) => {
      const next = new Map(previous);
      for (const source of sources) {
        if (select) {
          next.set(source.id, chooseMode(source, defaultMode));
        } else {
          next.delete(source.id);
        }
      }
      return next;
    });
  }, "toggleStaged");
  const loadImportableSources = /* @__PURE__ */ __name(async () => {
    if (selectedCourse === null) {
      return;
    }
    setLoading(true);
    state.setError(null);
    try {
      const item = await getImportableSources(contextId, selectedCourse.id);
      const existingExternalIds = new Set(state.externalSources.map((source) => source.id));
      const activities = item.courseActivities.filter((source) => !existingExternalIds.has(source.id));
      const documents = item.courseDocuments.filter((source) => !existingExternalIds.has(source.id));
      const nextStaged = /* @__PURE__ */ new Map();
      for (const source of [...activities, ...documents]) {
        const selectedMode = state.selection.get(source.id);
        if (selectedMode !== void 0) {
          nextStaged.set(source.id, selectedMode);
        }
      }
      setImportable({ course: selectedCourse, activities, documents });
      setStaged(nextStaged);
      setFilter("");
    } catch {
      state.showError("selector_loadimportsourceserror");
    } finally {
      setLoading(false);
    }
  }, "loadImportableSources");
  if (importable === null) {
    return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-between align-items-center mb-3", children: [
        /* @__PURE__ */ jsxDEV("h3", { className: "h6 mb-0", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_choosecourse", component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 121,
          columnNumber: 45
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 121,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "ghost",
            identifier: "back",
            component: "core",
            onClick: onClose,
            disabled: loading || saving
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
            lineNumber: 122,
            columnNumber: 21
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 120,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        CourseAutocomplete,
        {
          contextId,
          onChange: setSelectedCourse
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 131,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "primary",
          identifier: "selector_loadsources",
          onClick: () => {
            void loadImportableSources();
          },
          disabled: selectedCourse === null || saving || loading
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 135,
          columnNumber: 17
        },
        this
      ),
      loading && /* @__PURE__ */ jsxDEV("div", { className: "text-muted small mt-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "loading" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 143,
        columnNumber: 68
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 143,
        columnNumber: 29
      }, this),
      /* @__PURE__ */ jsxDEV(SelectorError, { error }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 145,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 119,
      columnNumber: 13
    }, this);
  }
  const rowContext = /* @__PURE__ */ __name((idPrefix) => ({
    idPrefix: `local_ai_content-source-selector-${contextId}-import-${idPrefix}`,
    selection: staged,
    readOnly: false,
    warnChars: 0,
    onToggle(source) {
      toggleStaged([source], !staged.has(source.id));
    },
    onToggleAll(sources) {
      toggleStaged(sources, sources.some((source) => !staged.has(source.id)));
    }
  }), "rowContext");
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-between align-items-center mb-3", children: [
      /* @__PURE__ */ jsxDEV("h3", { className: "h6 mb-0", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_importtitle", component: COMPONENT, params: importable.course.name }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 167,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 166,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "ghost",
          identifier: "selector_changecourse",
          onClick: () => {
            setSelectedCourse(null);
            setImportable(null);
          },
          disabled: loading || saving
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 169,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 165,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(SourceFilter, { id: `local_ai_content-source-selector-${contextId}-import-filter`, onChange: setFilter }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 181,
      columnNumber: 13
    }, this),
    isFiltering(filter) && [
      filterSources(filter, importable.activities),
      filterSources(filter, importable.documents)
    ].every((result) => result.visible.length === 0) && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 185,
      columnNumber: 63
    }, this),
    /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_courseactivities",
        emptyIdentifier: "selector_nocourseactivities",
        sources: importable.activities,
        filter,
        context: rowContext("activities")
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 186,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      SourceGroup,
      {
        titleIdentifier: "selector_coursedocuments",
        emptyIdentifier: "selector_nocoursedocuments",
        sources: importable.documents,
        filter,
        context: rowContext("documents")
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
        lineNumber: 193,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex gap-2 mt-3", children: [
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
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 202,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        StringButton,
        {
          variant: "primary",
          identifier: "add",
          component: "core",
          onClick: () => {
            onClose();
            state.addExternal([...importable.activities, ...importable.documents], staged);
          },
          disabled: saving || staged.size === 0
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
          lineNumber: 209,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 201,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(SelectorError, { error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
      lineNumber: 221,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/import_flow.tsx",
    lineNumber: 164,
    columnNumber: 9
  }, this);
}
__name(ImportFlow, "ImportFlow");
export {
  ImportFlow
};
//# sourceMappingURL=import_flow.dev.js.map
