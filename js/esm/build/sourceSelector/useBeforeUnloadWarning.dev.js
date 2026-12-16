var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Warning before leaving a page with unsaved changes of the source selector embedded into it.
 *
 * @module     local_ai_content/sourceSelector/useBeforeUnloadWarning
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect } from "react";
function useBeforeUnloadWarning(changed) {
  useEffect(() => {
    if (!changed) {
      return void 0;
    }
    const warn = /* @__PURE__ */ __name((event) => {
      event.preventDefault();
    }, "warn");
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [changed]);
}
__name(useBeforeUnloadWarning, "useBeforeUnloadWarning");
export {
  useBeforeUnloadWarning
};
//# sourceMappingURL=useBeforeUnloadWarning.dev.js.map
