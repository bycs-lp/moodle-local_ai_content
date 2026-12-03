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
const getSources = /* @__PURE__ */ __name(async (contextId) => request("GET", `contexts/${contextId}/sources`), "getSources");
const setSharing = /* @__PURE__ */ __name(async (contextId, cmIds, documentIds, enabled) => request("PATCH", `contexts/${contextId}/sources`, { body: { cmIds, documentIds, enabled } }), "setSharing");
const createDocument = /* @__PURE__ */ __name(async (contextId, scope, fields) => {
  await send("POST", `contexts/${contextId}/document-sources`, { body: { scope, ...fields } });
}, "createDocument");
const updateDocument = /* @__PURE__ */ __name(async (contextId, sourceId, fields) => request("PATCH", `contexts/${contextId}/document-sources/${sourceId}`, { body: fields }), "updateDocument");
const deleteDocument = /* @__PURE__ */ __name(async (contextId, sourceId) => {
  await send("DELETE", `contexts/${contextId}/document-sources/${sourceId}`);
}, "deleteDocument");
export {
  createDocument,
  deleteDocument,
  getSources,
  setSharing,
  updateDocument
};
//# sourceMappingURL=sources.dev.js.map
