var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the selectable sources of a context and saving their selection on every change.
 *
 * @module     local_ai_content/sourceSelector/useSelection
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
import { pluginString } from "../strings";
import { loadSourceSelection, saveSelection } from "./dataManager";
import { chooseMode } from "./helpers";
const NO_SOURCES = {
  globalDocuments: [],
  courseActivities: [],
  courseDocuments: [],
  courseSections: [],
  canSelect: false,
  canUseGlobalSources: false,
  fullContentWarnChars: 0,
  fullContentTotalWarnChars: 0
};
function useSelection(contextId, defaultMode) {
  const [sources, setSources] = useState(NO_SOURCES);
  const [externalSources, setExternalSources] = useState([]);
  const [selection, setSelection] = useState(/* @__PURE__ */ new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);
  const pendingSaves = useRef(0);
  const selectionReference = useRef(selection);
  const loadCounterReference = useRef(0);
  const showError = useCallback((identifier) => {
    pluginString(identifier).then(setError).catch(() => void 0);
  }, []);
  const applySelection = /* @__PURE__ */ __name((next) => {
    selectionReference.current = next;
    setSelection(next);
  }, "applySelection");
  const applyLoaded = useCallback((loaded) => {
    const { externalSources: loadedExternalSources, selectedSources, ...loadedSources } = loaded;
    setSources(loadedSources);
    setExternalSources(loadedExternalSources);
    const loadedSelection = new Map(selectedSources.map((source) => [source.id, source.mode]));
    selectionReference.current = loadedSelection;
    setSelection(loadedSelection);
  }, []);
  const loadSelection = useCallback((reload) => {
    loadCounterReference.current++;
    const load = loadCounterReference.current;
    setLoading(true);
    setError(null);
    loadSourceSelection(contextId, reload).then((loaded) => {
      if (load === loadCounterReference.current) {
        applyLoaded(loaded);
        setLoading(false);
      }
      return loaded;
    }).catch(() => {
      if (load !== loadCounterReference.current) {
        return;
      }
      showError("selector_loaderror");
      setLoading(false);
    });
  }, [contextId, applyLoaded, showError]);
  useEffect(() => {
    loadSelection(false);
  }, [loadSelection]);
  const updateSelection = /* @__PURE__ */ __name(async (change) => {
    const next = change(selectionReference.current);
    applySelection(next);
    setSaveSuccess(false);
    setError(null);
    setSaving(true);
    pendingSaves.current++;
    try {
      await saveSelection(contextId, [...next].map(([id, selectedMode]) => ({ id, mode: selectedMode })));
      setSaveSuccess(true);
    } catch {
      showError("selector_saveerror");
      try {
        applyLoaded(await loadSourceSelection(contextId, true));
      } catch {
      }
    } finally {
      pendingSaves.current--;
      if (pendingSaves.current === 0) {
        setSaving(false);
      }
    }
  }, "updateSelection");
  const toggle = /* @__PURE__ */ __name((source) => {
    void updateSelection((current) => {
      const next = new Map(current);
      if (next.has(source.id)) {
        next.delete(source.id);
      } else {
        next.set(source.id, chooseMode(source, defaultMode));
      }
      return next;
    });
  }, "toggle");
  const toggleAll = /* @__PURE__ */ __name((toggled) => {
    void updateSelection((current) => {
      const next = new Map(current);
      const allSelected = toggled.every((source) => next.has(source.id));
      for (const source of toggled) {
        if (allSelected) {
          next.delete(source.id);
        } else if (!next.has(source.id)) {
          next.set(source.id, chooseMode(source, defaultMode));
        }
      }
      return next;
    });
  }, "toggleAll");
  const changeMode = /* @__PURE__ */ __name((source, newMode) => {
    void updateSelection((current) => new Map(current).set(source.id, newMode));
  }, "changeMode");
  const removeExternal = /* @__PURE__ */ __name((source) => {
    setExternalSources((previous) => previous.filter((external) => external.id !== source.id));
    void updateSelection((current) => {
      const next = new Map(current);
      next.delete(source.id);
      return next;
    });
  }, "removeExternal");
  const addExternal = /* @__PURE__ */ __name((importable, staged) => {
    const { globalDocuments, courseActivities, courseDocuments } = sources;
    const localIds = new Set([...globalDocuments, ...courseActivities, ...courseDocuments].map((source) => source.id));
    setExternalSources((previous) => {
      const existingIds = new Set(previous.map((source) => source.id));
      const added = importable.filter((source) => staged.has(source.id) && !existingIds.has(source.id) && !localIds.has(source.id));
      return [...previous, ...added].sort((a, b) => a.name.localeCompare(b.name));
    });
    void updateSelection((current) => {
      const next = new Map(current);
      for (const [id, stagedMode] of staged) {
        next.set(id, stagedMode);
      }
      return next;
    });
  }, "addExternal");
  return {
    loading,
    sources,
    externalSources,
    listedSources: [...sources.globalDocuments, ...sources.courseActivities, ...sources.courseDocuments, ...externalSources],
    selection,
    saving,
    saveSuccess,
    error,
    setError,
    showError,
    refresh() {
      if (pendingSaves.current === 0) {
        loadSelection(true);
      }
    },
    toggle,
    toggleAll,
    changeMode,
    removeExternal,
    addExternal
  };
}
__name(useSelection, "useSelection");
export {
  useSelection
};
//# sourceMappingURL=useSelection.dev.js.map
