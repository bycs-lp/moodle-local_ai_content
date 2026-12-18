var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Types and pure helpers of the source management.
 *
 * @module     local_ai_content/sourceManager/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { isFiltering, matchesFilter } from "../filter";
const TABLE_CLASSES = "table table-sm table-hover table-borderless align-middle local_ai_content-source-table";
const TABLE_CONTAINER_CLASSES = "table-responsive local_ai_content-source-table-container";
const ID_PREFIX = "local_ai_content-manager";
const errorMessage = /* @__PURE__ */ __name((caught) => caught instanceof Error ? caught.message : String(caught), "errorMessage");
const isActive = /* @__PURE__ */ __name((state) => state.status === "queued" || state.status === "running", "isActive");
const canOfferIndexing = /* @__PURE__ */ __name((state, indexingAvailable) => indexingAvailable && (!state.hasIndex || state.canIndexCurrentModel && state.currentModel !== null), "canOfferIndexing");
const isIndexable = /* @__PURE__ */ __name((enabled, state, indexingAvailable) => enabled && !isActive(state) && canOfferIndexing(state, indexingAvailable), "isIndexable");
const isSearchable = /* @__PURE__ */ __name((state) => state.models.some((model) => model.status === "indexed" || model.status === "outdated"), "isSearchable");
const isPreviewOutdated = /* @__PURE__ */ __name((state) => {
  const searchable = state.models.filter((model) => model.status === "indexed" || model.status === "outdated");
  const shown = searchable.find((model) => model.model === state.currentModel) ?? searchable[0];
  return shown?.status === "outdated";
}, "isPreviewOutdated");
const filterOverview = /* @__PURE__ */ __name((query, sectionsWithModules, { modules, courseDocuments, globalDocuments }) => {
  const filtering = isFiltering(query);
  const visibleSections = sectionsWithModules.map(({ section, rows }) => ({
    section,
    rows: rows.filter((row) => matchesFilter(query, row.name, row.modDisplayName, section.name))
  })).filter((entry) => entry.rows.length > 0);
  const visibleModules = sectionsWithModules.length === 0 ? modules.filter((row) => matchesFilter(query, row.name, row.modDisplayName)) : visibleSections.flatMap((entry) => entry.rows);
  const visibleCourseDocuments = courseDocuments.filter((row) => matchesFilter(query, row.name, row.description));
  const visibleGlobalDocuments = globalDocuments.filter((row) => matchesFilter(query, row.name, row.description));
  return {
    visibleSections,
    visibleModules,
    visibleCourseDocuments,
    visibleGlobalDocuments,
    showModules: !filtering || visibleModules.length > 0,
    showCourseDocuments: !filtering || visibleCourseDocuments.length > 0,
    showGlobalDocuments: !filtering || visibleGlobalDocuments.length > 0,
    noMatch: filtering && visibleModules.length + visibleCourseDocuments.length + visibleGlobalDocuments.length === 0
  };
}, "filterOverview");
const setIds = /* @__PURE__ */ __name((current, ids, select) => {
  const next = new Set(current);
  for (const id of ids) {
    if (select) {
      next.add(id);
    } else {
      next.delete(id);
    }
  }
  return next;
}, "setIds");
const countSelected = /* @__PURE__ */ __name((ids, selected) => ids.filter((id) => selected.has(id)).length, "countSelected");
export {
  ID_PREFIX,
  TABLE_CLASSES,
  TABLE_CONTAINER_CLASSES,
  canOfferIndexing,
  countSelected,
  errorMessage,
  filterOverview,
  isActive,
  isIndexable,
  isPreviewOutdated,
  isSearchable,
  setIds
};
//# sourceMappingURL=helpers.dev.js.map
