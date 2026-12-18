var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook editing the source selection of a context, independent of how the selection is saved.
 *
 * The editor loads the selectable sources and keeps the edited selection (the draft) and the baseline it is compared with.
 * It saves nothing: the variants of the selector decide when and how the selection is saved, e.g. via the REST API
 * ({@link module:local_ai_content/sourceSelector/useSavedSelection}) or as value of a form element
 * ({@link module:local_ai_content/SourceSelectorField}).
 *
 * @module     local_ai_content/sourceSelector/useSelectionEditor
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useCallback, useRef, useState } from "react";
import { pluginString } from "../strings";
import {
  chooseMode,
  ownSources,
  setSelected,
  toggleAllSelected
} from "./helpers";
import {
  useSelectableSources
} from "./useSelectableSources";
const isSameSelection = /* @__PURE__ */ __name((first, second) => first.size === second.size && [...first].every(([id, mode]) => second.get(id) === mode), "isSameSelection");
function useSelectionEditor(contextId, defaultMode, initialSelection) {
  const [externalSources, setExternalSources] = useState([]);
  const [selection, setSelection] = useState(initialSelection ?? /* @__PURE__ */ new Map());
  const [error, setError] = useState(null);
  const selectionReference = useRef(selection);
  const externalSourcesReference = useRef(externalSources);
  const baselineReference = useRef({ selection, externalSources });
  const followsStoredReference = useRef(initialSelection === void 0);
  const firstLoadReference = useRef(true);
  const showError = useCallback((identifier) => {
    pluginString(identifier).then(setError).catch(() => void 0);
  }, []);
  const applyDraft = /* @__PURE__ */ __name((next) => {
    if (next.selection !== void 0) {
      selectionReference.current = next.selection;
      setSelection(next.selection);
    }
    if (next.externalSources !== void 0) {
      externalSourcesReference.current = next.externalSources;
      setExternalSources(next.externalSources);
    }
  }, "applyDraft");
  const keepSelectable = /* @__PURE__ */ __name((loaded, externals) => {
    const selectableIds = new Set([...ownSources(loaded.sources), ...externals].map((source) => source.id));
    return new Map([...selectionReference.current].filter(([id]) => selectableIds.has(id)));
  }, "keepSelectable");
  const applyLoaded = /* @__PURE__ */ __name((loaded, background) => {
    const firstLoad = firstLoadReference.current;
    firstLoadReference.current = false;
    if (!followsStoredReference.current) {
      const externals = firstLoad ? loaded.externalSources : externalSourcesReference.current;
      const kept = keepSelectable(loaded, externals);
      if (firstLoad) {
        baselineReference.current = { selection: kept, externalSources: externals };
      }
      applyDraft({ selection: kept, externalSources: externals });
      return;
    }
    const hasChanges = !isSameSelection(selectionReference.current, baselineReference.current.selection);
    const stored = { selection: loaded.selection, externalSources: loaded.externalSources };
    baselineReference.current = stored;
    if (background && hasChanges) {
      applyDraft({ selection: keepSelectable(loaded, externalSourcesReference.current) });
      return;
    }
    applyDraft(stored);
  }, "applyLoaded");
  const { loading, sources, refresh } = useSelectableSources(contextId, {
    onLoaded: applyLoaded,
    onError() {
      showError("selector_loaderror");
    }
  });
  const updateSelection = /* @__PURE__ */ __name((change) => {
    applyDraft({ selection: change(selectionReference.current) });
    setError(null);
  }, "updateSelection");
  const modeOf = /* @__PURE__ */ __name((source) => chooseMode(source, defaultMode), "modeOf");
  return {
    contextId,
    loading,
    sources,
    externalSources,
    listedSources: [...ownSources(sources), ...externalSources],
    selection,
    changed: !isSameSelection(selection, baselineReference.current.selection),
    error,
    setError,
    showError,
    refresh,
    toggle(source) {
      updateSelection((current) => setSelected(current, [source], !current.has(source.id), modeOf));
    },
    toggleAll(toggled) {
      updateSelection((current) => toggleAllSelected(current, toggled, modeOf));
    },
    chooseMode: modeOf,
    changeMode(source, newMode) {
      updateSelection((current) => new Map(current).set(source.id, newMode));
    },
    removeExternal(source) {
      applyDraft({ externalSources: externalSourcesReference.current.filter((external) => external.id !== source.id) });
      updateSelection((current) => setSelected(current, [source], false, modeOf));
    },
    addExternal(importable, staged) {
      const knownIds = new Set([...ownSources(sources), ...externalSourcesReference.current].map((source) => source.id));
      const added = importable.filter((source) => staged.has(source.id) && !knownIds.has(source.id));
      applyDraft({
        externalSources: [...externalSourcesReference.current, ...added].sort((a, b) => a.name.localeCompare(b.name))
      });
      updateSelection((current) => {
        const next = new Map(current);
        for (const [id, stagedMode] of staged) {
          next.set(id, stagedMode);
        }
        return next;
      });
    },
    getDraft: /* @__PURE__ */ __name(() => ({ selection: selectionReference.current, externalSources: externalSourcesReference.current }), "getDraft"),
    commit(saved) {
      baselineReference.current = saved;
      applyDraft(saved);
    },
    reset() {
      applyDraft(baselineReference.current);
      setError(null);
    }
  };
}
__name(useSelectionEditor, "useSelectionEditor");
export {
  useSelectionEditor
};
//# sourceMappingURL=useSelectionEditor.dev.js.map
