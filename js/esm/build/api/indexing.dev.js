var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * REST calls indexing sources and reading their index.
 *
 * @module     local_ai_content/api/indexing
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { request } from "./client";
const indexSources = /* @__PURE__ */ __name(async (sourceIds) => {
  const response = await request("POST", "source-indexes", { body: { sourceIds } });
  return response.items;
}, "indexSources");
const getIndexStates = /* @__PURE__ */ __name(async (contextId) => request("GET", `contexts/${contextId}/index-states`), "getIndexStates");
const getIndexedChunks = /* @__PURE__ */ __name(async (contextId, sourceId, page) => request("GET", `contexts/${contextId}/sources/${sourceId}/indexed-chunks`, { params: { page: String(page) } }), "getIndexedChunks");
export {
  getIndexStates,
  getIndexedChunks,
  indexSources
};
//# sourceMappingURL=indexing.dev.js.map
