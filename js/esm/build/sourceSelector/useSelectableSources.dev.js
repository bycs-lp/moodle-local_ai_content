var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook loading the selectable sources of a context and the selection stored for it.
 *
 * @module     local_ai_content/sourceSelector/useSelectableSources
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
import { loadSourceSelection } from "./dataManager";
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
const toLoadedSources = /* @__PURE__ */ __name((loaded) => {
  const { externalSources, selectedSources, ...sources } = loaded;
  return {
    sources,
    selection: new Map(selectedSources.map((source) => [source.id, source.mode])),
    externalSources
  };
}, "toLoadedSources");
function useSelectableSources(contextId, callbacks) {
  const [sources, setSources] = useState(NO_SOURCES);
  const [loading, setLoading] = useState(true);
  const callbacksReference = useRef(callbacks);
  callbacksReference.current = callbacks;
  const loadCounterReference = useRef(0);
  const load = useCallback((background) => {
    const loadNumber = ++loadCounterReference.current;
    if (!background) {
      setLoading(true);
    }
    loadSourceSelection(contextId, true).then((result) => {
      if (loadNumber === loadCounterReference.current) {
        const loaded = toLoadedSources(result);
        setSources(loaded.sources);
        callbacksReference.current.onLoaded(loaded, background);
        setLoading(false);
      }
      return result;
    }).catch(() => {
      if (loadNumber !== loadCounterReference.current) {
        return;
      }
      callbacksReference.current.onError();
      setLoading(false);
    });
  }, [contextId]);
  useEffect(() => {
    load(false);
  }, [load]);
  return {
    loading,
    sources,
    refresh() {
      load(true);
    }
  };
}
__name(useSelectableSources, "useSelectableSources");
export {
  NO_SOURCES,
  useSelectableSources
};
//# sourceMappingURL=useSelectableSources.dev.js.map
