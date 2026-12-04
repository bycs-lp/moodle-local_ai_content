var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * REST calls managing the sources of a course.
 *
 * @module     local_ai_content/api/sources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { request, send } from "./client";
const getSourceOverview = /* @__PURE__ */ __name(async (contextId) => request("GET", `contexts/${contextId}/source-overview`), "getSourceOverview");
const setSharing = /* @__PURE__ */ __name(async (contextId, cmIds, documentIds, enabled) => request("PATCH", `contexts/${contextId}/source-overview`, {
  body: {
    modules: cmIds.map((cmId) => ({ cmId, enabled })),
    documents: documentIds.map((id) => ({ id, enabled }))
  }
}), "setSharing");
const createDocument = /* @__PURE__ */ __name(async (contextId, scope, fields) => {
  await send("POST", `contexts/${contextId}/sources`, { body: { scope, ...fields } });
}, "createDocument");
const updateDocument = /* @__PURE__ */ __name(async (contextId, sourceId, fields) => {
  await send("PATCH", `contexts/${contextId}/sources/${sourceId}`, { body: fields });
}, "updateDocument");
const deleteDocument = /* @__PURE__ */ __name(async (contextId, sourceId) => {
  await send("DELETE", `contexts/${contextId}/sources/${sourceId}`);
}, "deleteDocument");
export {
  createDocument,
  deleteDocument,
  getSourceOverview,
  setSharing,
  updateDocument
};
//# sourceMappingURL=sources.dev.js.map
