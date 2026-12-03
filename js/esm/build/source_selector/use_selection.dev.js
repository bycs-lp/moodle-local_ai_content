var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the selectable sources of a context and saving their selection on every change.
 *
 * @module     local_ai_content/source_selector/use_selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { pluginString } from "../strings";
import { loadSourceSelection, saveSelection } from "./data_manager";
import { chooseMode } from "./helpers";
const NO_SOURCES = {
  globalDocuments: [],
  courseActivities: [],
  courseDocuments: [],
  courseSections: [],
  canSelect: false,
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
  const showError = /* @__PURE__ */ __name((identifier) => {
    pluginString(identifier).then(setError).catch(() => void 0);
  }, "showError");
  const loadSelection = /* @__PURE__ */ __name((reload) => {
    setLoading(true);
    setError(null);
    loadSourceSelection(contextId, reload).then((loaded) => {
      const { externalSources: loadedExternalSources, selectedSources, ...loadedSources } = loaded;
      setSources(loadedSources);
      setExternalSources(loadedExternalSources);
      setSelection(new Map(selectedSources.map((source) => [source.id, source.mode])));
      setLoading(false);
      return loaded;
    }).catch(() => {
      showError("selector_loaderror");
      setLoading(false);
    });
  }, "loadSelection");
  useEffect(() => {
    loadSelection(false);
  }, [contextId]);
  const updateSelection = /* @__PURE__ */ __name(async (next) => {
    setSelection(next);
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
        const stored = await loadSourceSelection(contextId, true);
        setExternalSources(stored.externalSources);
        setSelection(new Map(stored.selectedSources.map((source) => [source.id, source.mode])));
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
    const next = new Map(selection);
    if (next.has(source.id)) {
      next.delete(source.id);
    } else {
      next.set(source.id, chooseMode(source, defaultMode));
    }
    void updateSelection(next);
  }, "toggle");
  const toggleAll = /* @__PURE__ */ __name((toggled) => {
    const next = new Map(selection);
    const allSelected = toggled.every((source) => next.has(source.id));
    for (const source of toggled) {
      if (allSelected) {
        next.delete(source.id);
      } else if (!next.has(source.id)) {
        next.set(source.id, chooseMode(source, defaultMode));
      }
    }
    void updateSelection(next);
  }, "toggleAll");
  const changeMode = /* @__PURE__ */ __name((source, newMode) => {
    const next = new Map(selection);
    next.set(source.id, newMode);
    void updateSelection(next);
  }, "changeMode");
  const removeExternal = /* @__PURE__ */ __name((source) => {
    setExternalSources((previous) => previous.filter((external) => external.id !== source.id));
    const next = new Map(selection);
    next.delete(source.id);
    void updateSelection(next);
  }, "removeExternal");
  const addExternal = /* @__PURE__ */ __name((importable, staged) => {
    const { globalDocuments, courseActivities, courseDocuments } = sources;
    const localIds = new Set([...globalDocuments, ...courseActivities, ...courseDocuments].map((source) => source.id));
    setExternalSources((previous) => {
      const existingIds = new Set(previous.map((source) => source.id));
      const added = importable.filter((source) => staged.has(source.id) && !existingIds.has(source.id) && !localIds.has(source.id));
      return [...previous, ...added].sort((a, b) => a.name.localeCompare(b.name));
    });
    const next = new Map(selection);
    for (const [id, stagedMode] of staged) {
      next.set(id, stagedMode);
    }
    void updateSelection(next);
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
//# sourceMappingURL=use_selection.dev.js.map
