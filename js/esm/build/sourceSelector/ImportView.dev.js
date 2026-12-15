var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * View of the source selector adding sources of another course: the course search with the sources of the chosen course
 * below.
 *
 * @module     local_ai_content/sourceSelector/ImportView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useRef, useState } from "react";
import { getImportableSources } from "../api/selection";
import { NoFilterMatch, SourceFilter } from "../SourceUi";
import { COMPONENT } from "../strings";
import { CourseAutocomplete } from "./CourseAutocomplete";
import { SelectorError, StringButton } from "./Common";
import {
  hasNoFilterMatch,
  selectorElementId,
  setSelected,
  toggleAllSelected
} from "./helpers";
import { BackButton, PanelFrame } from "./PanelFrame";
import { SourceGroup } from "./SourceGroup";
import MoodleString from "@moodle/lms/core/String";
function ImportView({ state, onBack }) {
  const [importable, setImportable] = useState(null);
  const [staged, setStaged] = useState(/* @__PURE__ */ new Map());
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const loadCounterReference = useRef(0);
  const { contextId, saving, error } = state;
  const loadImportableSources = /* @__PURE__ */ __name(async (course) => {
    const load = ++loadCounterReference.current;
    setImportable(null);
    setStaged(/* @__PURE__ */ new Map());
    setFilter("");
    state.setError(null);
    setLoading(course !== null);
    if (course === null) {
      return;
    }
    try {
      const item = await getImportableSources(contextId, course.id);
      if (load !== loadCounterReference.current) {
        return;
      }
      const existingExternalIds = new Set(state.externalSources.map((source) => source.id));
      const activities = item.courseActivities.filter((source) => !existingExternalIds.has(source.id));
      const documents = item.courseDocuments.filter((source) => !existingExternalIds.has(source.id));
      setImportable({ course, activities, documents });
      setStaged(new Map([...activities, ...documents].filter((source) => state.selection.has(source.id)).map((source) => [source.id, state.selection.get(source.id)])));
    } catch {
      if (load === loadCounterReference.current) {
        state.showError("selector_loadimportsourceserror");
      }
    } finally {
      if (load === loadCounterReference.current) {
        setLoading(false);
      }
    }
  }, "loadImportableSources");
  const rowContext = /* @__PURE__ */ __name((idPrefix) => ({
    idPrefix: selectorElementId(contextId, `import-${idPrefix}`),
    selection: staged,
    readOnly: false,
    warnChars: 0,
    onToggle(source) {
      setStaged((previous) => setSelected(previous, [source], !previous.has(source.id), state.chooseMode));
    },
    onToggleAll(sources) {
      setStaged((previous) => toggleAllSelected(previous, sources, state.chooseMode));
    }
  }), "rowContext");
  return /* @__PURE__ */ jsxDEV(
    PanelFrame,
    {
      title: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_choosecourse", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
        lineNumber: 126,
        columnNumber: 20
      }, this),
      navigation: /* @__PURE__ */ jsxDEV(BackButton, { onClick: onBack, disabled: saving }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
        lineNumber: 127,
        columnNumber: 25
      }, this),
      footer: /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV(
          StringButton,
          {
            variant: "secondary",
            identifier: "cancel",
            component: "core",
            onClick: onBack,
            disabled: saving
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
            lineNumber: 130,
            columnNumber: 21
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
              if (importable === null) {
                return;
              }
              onBack();
              state.addExternal([...importable.activities, ...importable.documents], staged);
            },
            disabled: saving || importable === null || staged.size === 0
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
            lineNumber: 137,
            columnNumber: 21
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
        lineNumber: 129,
        columnNumber: 17
      }, this),
      children: [
        /* @__PURE__ */ jsxDEV(
          CourseAutocomplete,
          {
            contextId,
            onChange: (course) => {
              void loadImportableSources(course);
            }
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
            lineNumber: 154,
            columnNumber: 13
          },
          this
        ),
        loading && /* @__PURE__ */ jsxDEV("div", { className: "text-muted small", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "loading" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
          lineNumber: 160,
          columnNumber: 59
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
          lineNumber: 160,
          columnNumber: 25
        }, this),
        importable !== null && /* @__PURE__ */ jsxDEV(Fragment, { children: [
          /* @__PURE__ */ jsxDEV(
            SourceFilter,
            {
              id: selectorElementId(contextId, "import-filter"),
              onChange: setFilter
            },
            importable.course.id,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
              lineNumber: 163,
              columnNumber: 21
            },
            this
          ),
          hasNoFilterMatch(filter, [{ sources: importable.activities }, { sources: importable.documents }]) && /* @__PURE__ */ jsxDEV(NoFilterMatch, {}, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
            lineNumber: 170,
            columnNumber: 28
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
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
              lineNumber: 171,
              columnNumber: 21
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
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
              lineNumber: 178,
              columnNumber: 21
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
          lineNumber: 162,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV(SelectorError, { error }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
          lineNumber: 188,
          columnNumber: 13
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/ImportView.tsx",
      lineNumber: 125,
      columnNumber: 9
    },
    this
  );
}
__name(ImportView, "ImportView");
export {
  ImportView
};
//# sourceMappingURL=ImportView.dev.js.map
