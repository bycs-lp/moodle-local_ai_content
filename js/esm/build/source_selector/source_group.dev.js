var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Groups of sources in the source selector, optionally split into collapsible course sections.
 *
 * @module     local_ai_content/source_selector/source_group
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  use,
  useEffect,
  useRef,
  useState
} from "react";
import { Checkbox } from "@moodlehq/design-system";
import { isFiltering, SectionToggle } from "../source_ui";
import { COMPONENT, pluginString } from "../strings";
import { filterSources } from "./helpers";
import { SourceRow } from "./source_row";
import MoodleString from "@moodle/lms/core/String";
function BulkCheckbox({ id, name, sources, context }) {
  const count = sources.filter((source) => context.selection.has(source.id)).length;
  return /* @__PURE__ */ jsxDEV(
    Checkbox,
    {
      id,
      checked: count > 0 && count === sources.length,
      indeterminate: count > 0 && count < sources.length,
      onChange: () => {
        context.onToggleAll(sources);
      },
      disabled: context.readOnly,
      hideLabel: true,
      label: use(pluginString("selector_selectgroup", name))
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 49,
      columnNumber: 9
    },
    this
  );
}
__name(BulkCheckbox, "BulkCheckbox");
function CourseSectionGroup({ section, sources, initiallyExpanded, filter, context }) {
  const initiallyOpen = initiallyExpanded || sources.some((source) => context.selection.has(source.id));
  const [expanded, setExpanded] = useState(initiallyOpen);
  const listId = `${context.idPrefix}-section-${section.id}`;
  const expandedBeforeFilterReference = useRef(null);
  useEffect(() => {
    if (isFiltering(filter)) {
      setExpanded((current) => {
        expandedBeforeFilterReference.current ??= current;
        return true;
      });
    } else if (expandedBeforeFilterReference.current !== null) {
      setExpanded(expandedBeforeFilterReference.current);
      expandedBeforeFilterReference.current = null;
    }
  }, [filter]);
  return /* @__PURE__ */ jsxDEV("div", { className: "border-top", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center gap-2 py-2", children: [
      /* @__PURE__ */ jsxDEV(BulkCheckbox, { id: `${listId}-all`, name: section.name, sources, context }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
        lineNumber: 98,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        SectionToggle,
        {
          name: section.name,
          expanded,
          controls: listId,
          onToggle: () => {
            setExpanded(!expanded);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
          lineNumber: 99,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 97,
      columnNumber: 13
    }, this),
    expanded && /* @__PURE__ */ jsxDEV("ul", { id: listId, className: "list-unstyled mb-0 ps-4", children: sources.map((source) => /* @__PURE__ */ jsxDEV(SourceRow, { source, context }, source.id, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 110,
      columnNumber: 44
    }, this)) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 109,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
    lineNumber: 96,
    columnNumber: 9
  }, this);
}
__name(CourseSectionGroup, "CourseSectionGroup");
function SourceGroup({ titleIdentifier, emptyIdentifier, sources, sections = [], filter, context, actions }) {
  const title = use(pluginString(titleIdentifier));
  const groupId = `${context.idPrefix}-group`;
  const { visible, sectionsWithSources } = filterSources(filter, sources, sections);
  if (isFiltering(filter) && visible.length === 0) {
    return null;
  }
  return /* @__PURE__ */ jsxDEV("section", { className: "mb-4", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center gap-2 pb-1 border-bottom", children: [
      visible.length > 0 && /* @__PURE__ */ jsxDEV(BulkCheckbox, { id: `${groupId}-all`, name: title, sources: visible, context }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
        lineNumber: 146,
        columnNumber: 40
      }, this),
      /* @__PURE__ */ jsxDEV("h3", { className: "h6 mb-0 flex-grow-1", children: title }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
        lineNumber: 148,
        columnNumber: 17
      }, this),
      actions
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 145,
      columnNumber: 13
    }, this),
    sources.length === 0 && /* @__PURE__ */ jsxDEV("div", { className: "text-muted small mt-2", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: emptyIdentifier, component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 152,
      columnNumber: 56
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 152,
      columnNumber: 17
    }, this),
    sectionsWithSources.length > 0 && sectionsWithSources.map((entry) => /* @__PURE__ */ jsxDEV(
      CourseSectionGroup,
      {
        section: entry.section,
        sources: entry.sources,
        initiallyExpanded: sectionsWithSources.length === 1,
        filter,
        context
      },
      entry.section.id,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
        lineNumber: 155,
        columnNumber: 17
      },
      this
    )),
    visible.length > 0 && sectionsWithSources.length === 0 && /* @__PURE__ */ jsxDEV("ul", { className: "list-unstyled mb-0", children: visible.map((source) => /* @__PURE__ */ jsxDEV(SourceRow, { source, context }, source.id, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 166,
      columnNumber: 44
    }, this)) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
      lineNumber: 165,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/source_group.tsx",
    lineNumber: 144,
    columnNumber: 9
  }, this);
}
__name(SourceGroup, "SourceGroup");
export {
  SourceGroup
};
//# sourceMappingURL=source_group.dev.js.map
