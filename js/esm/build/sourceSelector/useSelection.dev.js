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
import {
  chooseMode,
  ownSources,
  setSelected,
  toggleAllSelected
} from "./helpers";
const NO_SOURCES = {
  globalDocuments: [],
  courseActivities: [],
  courseDocuments: [],
  courseSections: [],
  canSelect: false,
  canUseGlobalSources: false,
  fullContentWarnChars: 0,
  fullContentTotalWarnChars: 0,
  canManageSources: false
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
  const externalSourcesReference = useRef(externalSources);
  const loadCounterReference = useRef(0);
  const showError = useCallback((identifier) => {
    pluginString(identifier).then(setError).catch(() => void 0);
  }, []);
  const applySelection = /* @__PURE__ */ __name((next) => {
    selectionReference.current = next;
    setSelection(next);
  }, "applySelection");
  useEffect(() => {
    externalSourcesReference.current = externalSources;
  }, [externalSources]);
  const applyLoaded = useCallback((loaded, keepChanges) => {
    const { externalSources: loadedExternalSources, selectedSources, ...loadedSources } = loaded;
    const loadedSelection = new Map(selectedSources.map((source) => [source.id, source.mode]));
    const edited = selectionReference.current;
    const hasChanges = !isSameSelection(edited, storedReference.current.selection);
    storedReference.current = { selection: loadedSelection, externalSources: loadedExternalSources };
    setSources(loadedSources);
    let nextSelection = loadedSelection;
    if (keepChanges && hasChanges) {
      const selectableIds = new Set([...ownSources(loadedSources), ...externalSourcesReference.current].map((source) => source.id));
      nextSelection = new Map([...edited].filter(([id]) => selectableIds.has(id)));
    } else {
      setExternalSources(loadedExternalSources);
    }
    applySelection(nextSelection);
  }, []);
  const loadSelection = useCallback((reload, background) => {
    loadCounterReference.current++;
    const load = loadCounterReference.current;
    if (!background) {
      setLoading(true);
      setError(null);
    }
    loadSourceSelection(contextId, reload).then((loaded) => {
      if (load === loadCounterReference.current) {
        applyLoaded(loaded, background);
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
    loadSelection(false, false);
  }, [loadSelection]);
  const updateSelection = /* @__PURE__ */ __name((change) => {
    applySelection(change(selectionReference.current));
    setError(null);
  }, "updateSelection");
  const save = /* @__PURE__ */ __name(async () => {
    const submitted = {
      selection: selectionReference.current,
      externalSources: externalSourcesReference.current
    };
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
  const modeOf = /* @__PURE__ */ __name((source) => chooseMode(source, defaultMode), "modeOf");
  const toggle = /* @__PURE__ */ __name((source) => {
    updateSelection((current) => setSelected(current, [source], !current.has(source.id), modeOf));
  }, "toggle");
  const toggleAll = /* @__PURE__ */ __name((toggled) => {
    updateSelection((current) => toggleAllSelected(current, toggled, modeOf));
  }, "toggleAll");
  const changeMode = /* @__PURE__ */ __name((source, newMode) => {
    updateSelection((current) => new Map(current).set(source.id, newMode));
  }, "changeMode");
  const removeExternal = /* @__PURE__ */ __name((source) => {
    setExternalSources((previous) => previous.filter((external) => external.id !== source.id));
    updateSelection((current) => setSelected(current, [source], false, modeOf));
  }, "removeExternal");
  const addExternal = /* @__PURE__ */ __name((importable, staged) => {
    const localIds = new Set(ownSources(sources).map((source) => source.id));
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
    contextId,
    loading,
    sources,
    externalSources,
    listedSources: [...ownSources(sources), ...externalSources],
    selection,
    changed: !isSameSelection(selection, storedReference.current.selection),
    saving,
    error,
    setError,
    showError,
    refresh() {
      if (!savingReference.current) {
        loadSelection(true, true);
      }
    },
    toggle,
    toggleAll,
    chooseMode: modeOf,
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
