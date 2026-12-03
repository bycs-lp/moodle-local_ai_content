var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook keeping the filter and the expanded course sections of the source management.
 *
 * @module     local_ai_content/source_manager/use_overview_filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useRef, useState } from "react";
import { isFiltering } from "../source_ui";
import { filterOverview, setIds } from "./helpers";
function useOverviewFilter(payload) {
  const [expandedSections, setExpandedSections] = useState(null);
  const [filter, setFilter] = useState("");
  const expandedBeforeFilterReference = useRef(null);
  const sectionsWithModules = payload.courseSections.map((section) => ({ section, rows: payload.modules.filter((row) => row.sectionId === section.id) })).filter((entry) => entry.rows.length > 0);
  const expanded = expandedSections ?? new Set(sectionsWithModules.filter((entry) => sectionsWithModules.length === 1 || entry.rows.some((row) => row.enabled)).map((entry) => entry.section.id));
  const filtered = filterOverview(filter, sectionsWithModules, payload);
  const changeFilter = /* @__PURE__ */ __name((query) => {
    setFilter(query);
    if (isFiltering(query)) {
      if (!isFiltering(filter)) {
        expandedBeforeFilterReference.current = expandedSections;
      }
      const matching = filterOverview(query, sectionsWithModules, payload).visibleSections;
      setExpandedSections(new Set(matching.map((entry) => entry.section.id)));
    } else if (isFiltering(filter)) {
      setExpandedSections(expandedBeforeFilterReference.current);
    }
  }, "changeFilter");
  const toggleSection = /* @__PURE__ */ __name((sectionId) => {
    setExpandedSections(setIds(expanded, [sectionId], !expanded.has(sectionId)));
  }, "toggleSection");
  return {
    sectionsWithModules,
    expanded,
    filtered,
    changeFilter,
    toggleSection
  };
}
__name(useOverviewFilter, "useOverviewFilter");
export {
  useOverviewFilter
};
//# sourceMappingURL=use_overview_filter.dev.js.map
