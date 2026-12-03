var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the sources of the source management, polling their index states and changing them.
 *
 * @module     local_ai_content/source_manager/use_source_overview
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { getIndexStates, indexSources } from "../api/indexing";
import { getSources, setSharing } from "../api/sources";
import { COMPONENT, pluginString } from "../strings";
import { errorMessage, isActive } from "./helpers";
import Log from "@moodle/lms/core/log";
function useSourceOverview(contextid) {
  const [payload, setPayload] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [pollIntervalMs, setPollIntervalMs] = useState(5e3);
  const loggedDebugInfoReference = useRef({});
  const hasActiveTasks = payload !== null && [
    ...payload.modules,
    ...payload.globalDocuments,
    ...payload.courseDocuments
  ].some((row) => isActive(row.indexState));
  const logDebugInfo = /* @__PURE__ */ __name((states) => {
    for (const state of states) {
      if (state.debugInfo === "" || loggedDebugInfoReference.current[state.sourceId] === state.debugInfo) {
        continue;
      }
      loggedDebugInfoReference.current[state.sourceId] = state.debugInfo;
      Log.debug(`Indexing failed for source ${state.sourceId}:
${state.debugInfo}`, COMPONENT);
    }
  }, "logDebugInfo");
  const applyPayload = /* @__PURE__ */ __name((data) => {
    logDebugInfo([
      ...data.modules,
      ...data.globalDocuments,
      ...data.courseDocuments
    ].map((row) => row.indexState));
    setPayload(data);
  }, "applyPayload");
  const applyIndexStates = /* @__PURE__ */ __name((states) => {
    logDebugInfo(states);
    const byId = new Map(states.map((state) => [state.sourceId, state]));
    const merge = /* @__PURE__ */ __name((row, sourceId) => {
      const state = byId.get(sourceId);
      return state ? { ...row, indexState: state } : row;
    }, "merge");
    setPayload((current) => current && {
      ...current,
      modules: current.modules.map((row) => merge(row, row.sourceId)),
      globalDocuments: current.globalDocuments.map((row) => merge(row, row.id)),
      courseDocuments: current.courseDocuments.map((row) => merge(row, row.id))
    });
  }, "applyIndexStates");
  const runAction = /* @__PURE__ */ __name(async (action, errorIdentifier = "manager_actionerror") => {
    setSaving(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (error_) {
      setError(await pluginString(errorIdentifier, errorMessage(error_)));
      return false;
    } finally {
      setSaving(false);
    }
  }, "runAction");
  const share = /* @__PURE__ */ __name(async (cmIds, documentIds, enabled) => runAction(async () => {
    applyPayload(await setSharing(contextid, cmIds, documentIds, enabled));
  }), "share");
  const index = /* @__PURE__ */ __name(async (sourceIds) => runAction(async () => {
    applyIndexStates(await indexSources(sourceIds));
  }, "manager_indexerror"), "index");
  useEffect(() => {
    getSources(contextid).then(applyPayload).catch(async (error_) => {
      setError(await pluginString("manager_loaderror", errorMessage(error_)));
    });
  }, [contextid]);
  useEffect(() => {
    if (!hasActiveTasks) {
      return void 0;
    }
    const timer = setInterval(() => {
      getIndexStates(contextid).then((data) => {
        setPollIntervalMs(data.pollIntervalSeconds * 1e3);
        applyIndexStates(data.items);
      }).catch(() => void 0);
    }, pollIntervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [hasActiveTasks, contextid, pollIntervalMs]);
  return {
    payload,
    saving,
    error,
    setError,
    applyPayload,
    runAction,
    share,
    index
  };
}
__name(useSourceOverview, "useSourceOverview");
export {
  useSourceOverview
};
//# sourceMappingURL=use_source_overview.dev.js.map
