var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/source_selector/data_manager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { request, send } from "./client";
const getSourceSelection = /* @__PURE__ */ __name(async (contextId) => request("GET", `contexts/${contextId}/source-selections`), "getSourceSelection");
const saveSourceSelection = /* @__PURE__ */ __name(async (contextId, selectedSources) => {
  await send("PUT", `contexts/${contextId}/source-selections`, { body: { selectedSources } });
}, "saveSourceSelection");
const getImportableCourses = /* @__PURE__ */ __name(async (contextId, search, pageSize) => request("GET", `contexts/${contextId}/source-selections/importable-courses`, {
  params: { search, pagesize: String(pageSize) }
}), "getImportableCourses");
const getImportableSources = /* @__PURE__ */ __name(async (contextId, sourceCourseId) => request("GET", `contexts/${contextId}/source-selections/importable-sources`, {
  params: { sourceCourseId: String(sourceCourseId) }
}), "getImportableSources");
export {
  getImportableCourses,
  getImportableSources,
  getSourceSelection,
  saveSourceSelection
};
//# sourceMappingURL=selection.dev.js.map
