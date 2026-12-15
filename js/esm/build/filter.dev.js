var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Filtering of the listed sources by the text typed into the filter field.
 *
 * @module     local_ai_content/filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const matchesFilter = /* @__PURE__ */ __name((query, ...texts) => {
  const haystack = texts.join(" ").toLocaleLowerCase();
  return query.toLocaleLowerCase().split(/\s+/u).filter((word) => word !== "").every((word) => haystack.includes(word));
}, "matchesFilter");
const isFiltering = /* @__PURE__ */ __name((query) => query.trim() !== "", "isFiltering");
export {
  isFiltering,
  matchesFilter
};
//# sourceMappingURL=filter.dev.js.map
