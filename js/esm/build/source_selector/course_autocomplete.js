import{useEffect as g,useRef as u}from"react";import{COMPONENT as h,pluginString as m}from"../strings";import{requireAsync as d}from"@moodle/lms/core/amd";import v from"@moodle/lms/core/String";import{jsx as r,jsxs as b}from"react/jsx-runtime";/**
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/source_selector/course_autocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function P({contextId:n,onChange:l}){const c=u(null),s=u(l);s.current=l;const o=`local_ai_content-course-search-${n}`;return g(()=>{const i=c.current,e=document.createElement("select");e.id=o,e.dataset.contextid=String(n),i.append(e);let a=!1;return(async()=>{const[p,f]=await Promise.all([d("core/form-autocomplete"),d("jquery")]);a||(await p.enhanceField(`#${o}`,!1,"local_ai_content/course_search",m("selector_coursesearch"),!1,!0,m("selector_coursesearch_nocourse")),f(e).on("change",()=>{const t=e.selectedOptions.item(0);s.current(t===null||t.value===""?null:{id:Number(t.value),name:t.text})}))})(),()=>{a=!0,i.replaceChildren()}},[o,n]),b("div",{className:"mb-3",children:[r("label",{className:"form-label",htmlFor:o,children:r(v,{identifier:"selector_course",component:h})}),r("div",{ref:c})]})}export{P as CourseAutocomplete};
