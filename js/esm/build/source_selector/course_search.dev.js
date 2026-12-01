var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Ajax handler of core/form-autocomplete searching the courses to add sources from.
 *
 * Used through the AMD module local_ai_content/course_search, as core/form-autocomplete loads its ajax handler with
 * RequireJS. The select element carries the context id (data-contextid), whether all courses are searched
 * (data-searchall) and the minimum length of the search term in that case (data-minsearchlength).
 *
 * @module     local_ai_content/source_selector/course_search
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { COMPONENT } from "../strings";
import Fetch from "@moodle/lms/core/fetch";
import { getString } from "@moodle/lms/core/stringUtils";
const MAX_RESULTS = 1e3;
const transport = /* @__PURE__ */ __name(async (selector, query, callback) => {
  const select = document.querySelector(selector);
  const search = query.trim();
  const minLength = Number(select.dataset.minsearchlength);
  try {
    if (select.dataset.searchall === "1" && search.length < minLength) {
      callback(await getString("selector_coursesearch_minlength", COMPONENT, minLength));
      return;
    }
    const response = await Fetch.performGet(
      COMPONENT,
      `contexts/${select.dataset.contextid}/source-selections/importable-courses`,
      { params: { search, pagesize: String(MAX_RESULTS) } }
    );
    const data = await response.json();
    if (data.pagination.totalItems > MAX_RESULTS) {
      callback(await getString("selector_coursesearch_toomany", COMPONENT, data.pagination.totalItems));
    } else if (data.items.length === 0 && search === "") {
      callback(await getString("selector_nocourses", COMPONENT));
    } else {
      callback(data.items);
    }
  } catch {
    callback(await getString("selector_loadcourseserror", COMPONENT));
  }
}, "transport");
const processResults = /* @__PURE__ */ __name((selector, results) => {
  if (typeof results === "string") {
    return results;
  }
  return results.map((course) => ({ value: course.id, label: `${course.name} (${course.shortName})` }));
}, "processResults");
export {
  processResults,
  transport
};
//# sourceMappingURL=course_search.dev.js.map
