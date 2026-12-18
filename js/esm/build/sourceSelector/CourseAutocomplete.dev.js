var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/sourceSelector/CourseAutocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef } from "react";
import { loadAutocomplete, loadJquery } from "../coreModules";
import { COMPONENT, pluginString } from "../strings";
import Pending from "@moodle/lms/core/pending";
import MoodleString from "@moodle/lms/core/String";
function CourseAutocomplete({ contextId, onChange }) {
  const containerReference = useRef(null);
  const onChangeReference = useRef(onChange);
  onChangeReference.current = onChange;
  const id = `local_ai_content-course-search-${contextId}`;
  useEffect(() => {
    const container = containerReference.current;
    const select = document.createElement("select");
    select.id = id;
    select.dataset.contextid = String(contextId);
    container.append(select);
    let cancelled = false;
    const pending = new Pending("local_ai_content/CourseAutocomplete:enhance");
    void (async () => {
      try {
        const [autocomplete, jquery] = await Promise.all([loadAutocomplete(), loadJquery()]);
        if (cancelled) {
          return;
        }
        await autocomplete.enhanceField(
          `#${id}`,
          false,
          "local_ai_content/course_search",
          pluginString("selector_coursesearch"),
          false,
          true,
          pluginString("selector_coursesearch_nocourse")
        );
        jquery(select).on("change", () => {
          const option = select.selectedOptions.item(0);
          onChangeReference.current(option === null || option.value === "" ? null : { id: Number(option.value), name: option.text });
        });
      } finally {
        pending.resolve();
      }
    })();
    return () => {
      cancelled = true;
      container.replaceChildren();
    };
  }, [id, contextId]);
  return /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-start gap-3 mb-3", children: [
    /* @__PURE__ */ jsxDEV("label", { className: "col-form-label flex-shrink-0", htmlFor: id, children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_course", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/CourseAutocomplete.tsx",
      lineNumber: 111,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/CourseAutocomplete.tsx",
      lineNumber: 110,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { ref: containerReference, className: "flex-grow-1 local_ai_content-course-search" }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/CourseAutocomplete.tsx",
      lineNumber: 114,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/CourseAutocomplete.tsx",
    lineNumber: 109,
    columnNumber: 9
  }, this);
}
__name(CourseAutocomplete, "CourseAutocomplete");
export {
  CourseAutocomplete
};
//# sourceMappingURL=CourseAutocomplete.dev.js.map
