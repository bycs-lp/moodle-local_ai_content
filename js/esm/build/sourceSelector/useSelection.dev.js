var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the selectable sources of a context and editing their selection until it is saved.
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
const isSameSelection = /* @__PURE__ */ __name((first, second) => first.size === second.size && [...first].every(([id, mode]) => second.get(id) === mode), "isSameSelection");
function useSelection(contextId, defaultMode) {
  const [sources, setSources] = useState(NO_SOURCES);
  const [externalSources, setExternalSources] = useState([]);
  const [selection, setSelection] = useState(/* @__PURE__ */ new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const savingReference = useRef(false);
  const selectionReference = useRef(selection);
  const storedReference = useRef({ selection, externalSources });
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
    storedReference.current = { selection: loadedSelection, externalSources: loadedExternalSources };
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
  const updateSelection = /* @__PURE__ */ __name((change) => {
    applySelection(change(selectionReference.current));
    setError(null);
  }, "updateSelection");
  const save = /* @__PURE__ */ __name(async () => {
    const submitted = { selection: selectionReference.current, externalSources };
    setError(null);
    setSaving(true);
    savingReference.current = true;
    try {
      await saveSelection(contextId, [...submitted.selection].map(([id, selectedMode]) => ({ id, mode: selectedMode })));
      storedReference.current = submitted;
      applySelection(submitted.selection);
      setExternalSources(submitted.externalSources);
      return true;
    } catch {
      showError("selector_saveerror");
      loadSourceSelection(contextId, true).catch(() => void 0);
      return false;
    } finally {
      savingReference.current = false;
      setSaving(false);
    }
  }, "save");
  const reset = /* @__PURE__ */ __name(() => {
    applySelection(storedReference.current.selection);
    setExternalSources(storedReference.current.externalSources);
    setError(null);
  }, "reset");
  const toggle = /* @__PURE__ */ __name((source) => {
    updateSelection((current) => {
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
    updateSelection((current) => {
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
    updateSelection((current) => new Map(current).set(source.id, newMode));
  }, "changeMode");
  const removeExternal = /* @__PURE__ */ __name((source) => {
    setExternalSources((previous) => previous.filter((external) => external.id !== source.id));
    updateSelection((current) => {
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
    updateSelection((current) => {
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
    changed: !isSameSelection(selection, storedReference.current.selection),
    saving,
    error,
    setError,
    showError,
    refresh() {
      if (!savingReference.current) {
        loadSelection(true);
      }
    },
    toggle,
    toggleAll,
    changeMode,
    removeExternal,
    addExternal,
    save,
    reset
  };
}
__name(useSelection, "useSelection");
export {
  useSelection
};
//# sourceMappingURL=useSelection.dev.js.map
