var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Types and pure helpers of the source selector.
 *
 * @module     local_ai_content/sourceSelector/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { isFiltering, matchesFilter } from "../filter";
const PAGE_CHARS = 3e3;
const MODES = ["full", "search"];
const MODE_ICONS = {
  full: "fa-file-lines",
  search: "fa-magnifying-glass"
};
const chooseMode = /* @__PURE__ */ __name((source, preferred) => source.modes.includes(preferred) ? preferred : source.modes[0], "chooseMode");
const setSelected = /* @__PURE__ */ __name((selection, sources, select, modeOf) => {
  const next = new Map(selection);
  for (const source of sources) {
    if (!select) {
      next.delete(source.id);
    } else if (!next.has(source.id)) {
      next.set(source.id, modeOf(source));
    }
  }
  return next;
}, "setSelected");
const toggleAllSelected = /* @__PURE__ */ __name((selection, sources, modeOf) => setSelected(selection, sources, sources.some((source) => !selection.has(source.id)), modeOf), "toggleAllSelected");
const serializeSelection = /* @__PURE__ */ __name((selection) => JSON.stringify([...selection].sort(([first], [second]) => first - second).map(([id, mode]) => ({ id, mode }))), "serializeSelection");
const ownSources = /* @__PURE__ */ __name((sources) => [...sources.globalDocuments, ...sources.courseActivities, ...sources.courseDocuments], "ownSources");
const selectorElementId = /* @__PURE__ */ __name((instanceId, name) => `local_ai_content-source-selector-${instanceId}-${name}`, "selectorElementId");
const getSizeString = /* @__PURE__ */ __name((length) => {
  if (length === null) {
    return ["selector_size_unknown", void 0];
  }
  if (length < PAGE_CHARS) {
    return ["selector_size_lessthanpage", void 0];
  }
  const pages = Math.round(length / PAGE_CHARS);
  return pages <= 1 ? ["selector_size_page", void 0] : ["selector_size_pages", pages];
}, "getSizeString");
const filterSources = /* @__PURE__ */ __name((filter, sources, sections = []) => {
  const grouped = sections.some((section) => sources.some((source) => source.sectionId === section.id));
  if (!grouped) {
    return { visible: sources.filter((source) => matchesFilter(filter, source.name, source.typeName)), sectionsWithSources: [] };
  }
  const sectionsWithSources = sections.map((section) => ({
    section,
    sources: sources.filter((source) => source.sectionId === section.id && matchesFilter(filter, source.name, source.typeName, section.name))
  })).filter((entry) => entry.sources.length > 0);
  return { visible: sectionsWithSources.flatMap((entry) => entry.sources), sectionsWithSources };
}, "filterSources");
const hasNoFilterMatch = /* @__PURE__ */ __name((filter, groups) => isFiltering(filter) && groups.every(({ sources, sections }) => filterSources(filter, sources, sections).visible.length === 0), "hasNoFilterMatch");
export {
  MODES,
  MODE_ICONS,
  chooseMode,
  filterSources,
  getSizeString,
  hasNoFilterMatch,
  ownSources,
  selectorElementId,
  serializeSelection,
  setSelected,
  toggleAllSelected
};
//# sourceMappingURL=helpers.dev.js.map
