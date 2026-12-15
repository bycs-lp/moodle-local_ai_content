var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Dialog asking what to do with unsaved changes of the source selection.
 *
 * @module     local_ai_content/sourceSelector/confirmUnsavedChanges
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { closeModal, openModal } from "../modal";
import { pluginString } from "../strings";
const DECISIONS = ["save", "discard", "cancel"];
const confirmUnsavedChanges = /* @__PURE__ */ __name(async ({ canSave }) => {
  let resolveDecision = /* @__PURE__ */ __name(() => void 0, "resolveDecision");
  const decision = new Promise((resolve) => {
    resolveDecision = resolve;
  });
  const question = await pluginString(canSave ? "selector_unsavedchanges_confirm" : "selector_discardchanges_confirm");
  const { modal, bodyRoot } = await openModal({
    title: await pluginString("selector_unsavedchanges"),
    small: true,
    footer: {
      template: "local_ai_content/unsaved_changes_footer",
      context: { cansave: canSave },
      onAction(action) {
        const chosen = DECISIONS.find((candidate) => candidate === action);
        if (chosen !== void 0) {
          resolveDecision(chosen);
          void closeModal(modal);
        }
      }
    },
    // Only the first decision counts, so hiding after a button has been clicked changes nothing.
    onHidden() {
      resolveDecision("cancel");
    }
  });
  bodyRoot.textContent = question;
  return decision;
}, "confirmUnsavedChanges");
export {
  confirmUnsavedChanges
};
//# sourceMappingURL=confirmUnsavedChanges.dev.js.map
