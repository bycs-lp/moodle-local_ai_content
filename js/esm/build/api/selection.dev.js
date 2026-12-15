var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/sourceSelector/dataManager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { request, requestAllItems, send } from "./client";
const getSelectableDocument = /* @__PURE__ */ __name(async (contextId, sourceId) => request("GET", `contexts/${contextId}/selectable-documents/${sourceId}`), "getSelectableDocument");
const getSourceSelection = /* @__PURE__ */ __name(async (contextId) => request("GET", `contexts/${contextId}/source-selection`), "getSourceSelection");
const saveSourceSelection = /* @__PURE__ */ __name(async (contextId, selectedSources) => {
  await send("PUT", `contexts/${contextId}/source-selection`, { body: { selectedSources } });
}, "saveSourceSelection");
const getImportableCourses = /* @__PURE__ */ __name(async (contextId, search, pageSize) => request("GET", `contexts/${contextId}/importable-courses`, {
  params: { search, pagesize: String(pageSize), sort: "fullname" }
}), "getImportableCourses");
const getImportableSources = /* @__PURE__ */ __name(async (contextId, sourceCourseId) => {
  const sources = await requestAllItems(`contexts/${contextId}/importable-sources`, {
    sourcecourseid: String(sourceCourseId)
  });
  return {
    courseActivities: sources.filter((source) => source.sourceType === "module"),
    courseDocuments: sources.filter((source) => source.sourceType !== "module")
  };
}, "getImportableSources");
export {
  getImportableCourses,
  getImportableSources,
  getSelectableDocument,
  getSourceSelection,
  saveSourceSelection
};
//# sourceMappingURL=selection.dev.js.map
