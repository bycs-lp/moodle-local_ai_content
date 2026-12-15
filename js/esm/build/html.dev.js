var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Helpers for HTML passed to core modules.
 *
 * @module     local_ai_content/html
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const escapeHtml = /* @__PURE__ */ __name((text) => {
  const element = document.createElement("span");
  element.textContent = text;
  return element.innerHTML;
}, "escapeHtml");
export {
  escapeHtml
};
//# sourceMappingURL=html.dev.js.map
