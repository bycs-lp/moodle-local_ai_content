var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the sources of the source management, polling their index states and changing them.
 *
 * @module     local_ai_content/sourceManager/useSourceOverview
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { getIndexStates, indexSources } from "../api/indexing";
import { getSourceOverview, setSharing } from "../api/sources";
import { loadToast } from "../coreModules";
import { escapeHtml } from "../html";
import { COMPONENT, pluginString } from "../strings";
import { errorMessage, isActive } from "./helpers";
import Log from "@moodle/lms/core/log";
import Pending from "@moodle/lms/core/pending";
const showErrorToast = /* @__PURE__ */ __name(async (message) => {
  const pending = new Pending("local_ai_content/useSourceOverview:errortoast");
  try {
    const toast = await loadToast();
    await toast.add(escapeHtml(message), { type: "danger", autohide: false, closeButton: true });
  } finally {
    pending.resolve();
  }
}, "showErrorToast");
function useSourceOverview(contextId) {
  const [payload, setPayload] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const loggedDebugInfoReference = useRef({});
  const hasActiveTasks = payload !== null && [
    ...payload.modules,
    ...payload.globalDocuments,
    ...payload.courseDocuments
  ].some((row) => isActive(row.indexState));
  const pollIntervalMs = payload === null ? 0 : payload.pollIntervalSeconds * 1e3;
  const logDebugInfo = useCallback((states) => {
    for (const state of states) {
      if (state.debugInfo === "" || loggedDebugInfoReference.current[state.sourceId] === state.debugInfo) {
        continue;
      }
      loggedDebugInfoReference.current[state.sourceId] = state.debugInfo;
      Log.debug(`Indexing failed for source ${state.sourceId}:
${state.debugInfo}`, COMPONENT);
    }
  }, []);
  const applyPayload = useCallback((data) => {
    logDebugInfo([
      ...data.modules,
      ...data.globalDocuments,
      ...data.courseDocuments
    ].map((row) => row.indexState));
    setPayload(data);
  }, [logDebugInfo]);
  const applyIndexStates = useCallback((states) => {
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
  }, [logDebugInfo]);
  const runAction = /* @__PURE__ */ __name(async (action, { errorIdentifier = "manager_actionerror", reportInDialog = false } = {}) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (error_) {
      const message = await pluginString(errorIdentifier, errorMessage(error_));
      if (reportInDialog) {
        setError(message);
      } else {
        await showErrorToast(message);
      }
      return false;
    } finally {
      setSaving(false);
    }
  }, "runAction");
  const share = /* @__PURE__ */ __name(async (cmIds, documentIds, enabled) => runAction(async () => {
    applyPayload(await setSharing(contextId, cmIds, documentIds, enabled));
  }), "share");
  const index = /* @__PURE__ */ __name(async (sourceIds) => runAction(async () => {
    applyIndexStates(await indexSources(contextId, sourceIds));
  }, { errorIdentifier: "manager_indexerror" }), "index");
  useEffect(() => {
    let cancelled = false;
    getSourceOverview(contextId).then((data) => {
      if (cancelled) {
        return;
      }
      applyPayload(data);
    }).catch(async (error_) => {
      const message = await pluginString("manager_loaderror", errorMessage(error_));
      if (cancelled) {
        return;
      }
      setError(message);
    });
    return () => {
      cancelled = true;
    };
  }, [contextId, applyPayload]);
  useEffect(() => {
    if (!hasActiveTasks) {
      return void 0;
    }
    let cancelled = false;
    let running = false;
    let timer;
    const poll = /* @__PURE__ */ __name(() => {
      timer = void 0;
      if (document.hidden) {
        return;
      }
      running = true;
      getIndexStates(contextId).then((states) => {
        if (!cancelled) {
          applyIndexStates(states);
        }
      }).catch(() => void 0).finally(() => {
        running = false;
        if (!cancelled) {
          timer = setTimeout(poll, pollIntervalMs);
        }
      });
    }, "poll");
    const resumeWhenShown = /* @__PURE__ */ __name(() => {
      if (!document.hidden && !running && timer === void 0) {
        poll();
      }
    }, "resumeWhenShown");
    timer = setTimeout(poll, pollIntervalMs);
    document.addEventListener("visibilitychange", resumeWhenShown);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resumeWhenShown);
    };
  }, [hasActiveTasks, contextId, pollIntervalMs, applyIndexStates]);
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
//# sourceMappingURL=useSourceOverview.dev.js.map
