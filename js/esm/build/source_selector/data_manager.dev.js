var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Data manager for the source selection of contexts.
 *
 * Single source of truth for the selected sources of a context. ES modules are singletons, so React components
 * importing this module and legacy AMD modules using the shim local_ai_content/source_selector share the same state.
 *
 * @module     local_ai_content/source_selector/data_manager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import Fetch from "@moodle/lms/core/fetch";
const loadPromises = /* @__PURE__ */ new Map();
const savePromises = /* @__PURE__ */ new Map();
const selections = /* @__PURE__ */ new Map();
const listeners = /* @__PURE__ */ new Map();
const parseSourceIds = /* @__PURE__ */ __name((sourceIds) => {
  const values = typeof sourceIds === "string" ? sourceIds.split(",") : sourceIds;
  const ids = values.map((id) => Number(String(id).trim())).filter((id) => Number.isSafeInteger(id) && id > 0);
  return [...new Set(ids)];
}, "parseSourceIds");
const setSelection = /* @__PURE__ */ __name((contextId, selectedSources) => {
  selections.set(contextId, selectedSources);
  const ids = selectedSources.map((source) => source.id);
  for (const listener of listeners.get(contextId) ?? []) {
    listener([...ids]);
  }
}, "setSelection");
const loadSourceSelection = /* @__PURE__ */ __name(async (contextId, reload = false) => {
  const cached = loadPromises.get(contextId);
  if (cached && !reload) {
    return cached;
  }
  const promise = Fetch.performGet("local_ai_content", `contexts/${contextId}/source-selections`).then(async (response) => response.json()).then((selection) => {
    setSelection(contextId, selection.selectedSources);
    return selection;
  }).catch((error) => {
    loadPromises.delete(contextId);
    throw error;
  });
  loadPromises.set(contextId, promise);
  return promise;
}, "loadSourceSelection");
const getSelectedSourceIds = /* @__PURE__ */ __name(async (contextId) => {
  if (!selections.has(contextId)) {
    await loadSourceSelection(contextId);
  }
  return selections.get(contextId).map((source) => source.id);
}, "getSelectedSourceIds");
const saveSelection = /* @__PURE__ */ __name(async (contextId, selectedSources) => {
  setSelection(contextId, selectedSources);
  const previous = savePromises.get(contextId) ?? Promise.resolve();
  const promise = previous.catch(() => void 0).then(async () => Fetch.performPut("local_ai_content", `contexts/${contextId}/source-selections`, {
    body: { selectedSources }
  })).then(() => {
    loadPromises.delete(contextId);
  });
  savePromises.set(contextId, promise);
  return promise;
}, "saveSelection");
const saveSelectedSourceIds = /* @__PURE__ */ __name(async (contextId, sourceIds) => {
  const currentModes = new Map((selections.get(contextId) ?? []).map((source) => [source.id, source.mode]));
  return saveSelection(contextId, parseSourceIds(sourceIds).map((id) => ({
    id,
    mode: currentModes.get(id) ?? "search"
  })));
}, "saveSelectedSourceIds");
const subscribe = /* @__PURE__ */ __name((contextId, listener) => {
  const contextListeners = listeners.get(contextId) ?? /* @__PURE__ */ new Set();
  contextListeners.add(listener);
  listeners.set(contextId, contextListeners);
  return () => {
    contextListeners.delete(listener);
    if (contextListeners.size === 0) {
      listeners.delete(contextId);
    }
  };
}, "subscribe");
export {
  getSelectedSourceIds,
  loadSourceSelection,
  parseSourceIds,
  saveSelectedSourceIds,
  saveSelection,
  subscribe
};
//# sourceMappingURL=data_manager.dev.js.map
