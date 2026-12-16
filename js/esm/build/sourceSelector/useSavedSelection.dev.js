var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook editing the source selection of a context and saving it via the REST API, used by the selector in a modal and
 * the selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useSavedSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useRef, useState } from "react";
import { loadSourceSelection, saveSelection } from "./dataManager";
import { useSelectionEditor } from "./useSelectionEditor";
function useSavedSelection(contextId, defaultMode) {
  const editor = useSelectionEditor(contextId, defaultMode);
  const [saving, setSaving] = useState(false);
  const savingReference = useRef(false);
  const save = /* @__PURE__ */ __name(async () => {
    const submitted = editor.getDraft();
    editor.setError(null);
    setSaving(true);
    savingReference.current = true;
    try {
      await saveSelection(contextId, [...submitted.selection].map(([id, mode]) => ({ id, mode })));
      editor.commit(submitted);
      return true;
    } catch {
      editor.showError("selector_saveerror");
      loadSourceSelection(contextId, true).catch(() => void 0);
      return false;
    } finally {
      savingReference.current = false;
      setSaving(false);
    }
  }, "save");
  return {
    editor: {
      ...editor,
      refresh() {
        if (!savingReference.current) {
          editor.refresh();
        }
      }
    },
    saving,
    save
  };
}
__name(useSavedSelection, "useSavedSelection");
export {
  useSavedSelection
};
//# sourceMappingURL=useSavedSelection.dev.js.map
