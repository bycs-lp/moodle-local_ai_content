var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Protection of the unsaved changes of a source selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useUnsavedChangesGuard
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef } from "react";
const isShown = /* @__PURE__ */ __name((rootReference) => rootReference.current?.checkVisibility() ?? false, "isShown");
function useUnsavedChangesGuard(rootReference, state, saveOnSubmit) {
  const stateReference = useRef(state);
  const changedReference = useRef(state.changed);
  const resubmittingReference = useRef(false);
  const savingForSubmitReference = useRef(false);
  useEffect(() => {
    stateReference.current = state;
    changedReference.current = state.changed;
  });
  useEffect(() => {
    const warn = /* @__PURE__ */ __name((event) => {
      if (changedReference.current && isShown(rootReference)) {
        event.preventDefault();
      }
    }, "warn");
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [rootReference]);
  useEffect(() => {
    const form = rootReference.current?.closest("form");
    if (!saveOnSubmit || form === null || form === void 0) {
      return void 0;
    }
    const saveBeforeSubmit = /* @__PURE__ */ __name((event) => {
      if (event.target !== form) {
        return;
      }
      if (resubmittingReference.current) {
        resubmittingReference.current = false;
        return;
      }
      const { submitter } = event;
      if (submitter instanceof HTMLElement && submitter.dataset.cancel !== void 0) {
        return;
      }
      if (!isShown(rootReference)) {
        return;
      }
      const { current } = stateReference;
      if (!savingForSubmitReference.current && !current.saving && !current.changed) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (savingForSubmitReference.current || current.saving) {
        return;
      }
      savingForSubmitReference.current = true;
      void current.save().then((saved) => {
        savingForSubmitReference.current = false;
        if (!saved) {
          rootReference.current?.scrollIntoView({ block: "nearest" });
          return saved;
        }
        changedReference.current = false;
        resubmittingReference.current = true;
        form.requestSubmit(submitter);
        return saved;
      });
    }, "saveBeforeSubmit");
    document.addEventListener("submit", saveBeforeSubmit, { capture: true });
    return () => {
      document.removeEventListener("submit", saveBeforeSubmit, { capture: true });
    };
  }, [rootReference, saveOnSubmit]);
}
__name(useUnsavedChangesGuard, "useUnsavedChangesGuard");
export {
  useUnsavedChangesGuard
};
//# sourceMappingURL=useUnsavedChangesGuard.dev.js.map
