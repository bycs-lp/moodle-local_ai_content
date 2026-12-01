import{useEffect as b,useRef as d}from"react";import{COMPONENT as v,pluginString as p}from"../strings";import{requireAsync as g}from"@moodle/lms/core/amd";import y from"@moodle/lms/core/String";import{jsx as r,jsxs as S}from"react/jsx-runtime";/**
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/source_selector/course_autocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function q({contextId:n,searchAll:l,minSearchLength:s,onChange:c}){const a=d(null),i=d(c);i.current=c;const o=`local_ai_content-course-search-${n}`;return b(()=>{const u=a.current,e=document.createElement("select");e.id=o,e.dataset.contextid=String(n),e.dataset.searchall=l?"1":"0",e.dataset.minsearchlength=String(s),u.append(e);let m=!1;return(async()=>{const[f,h]=await Promise.all([g("core/form-autocomplete"),g("jquery")]);m||(await f.enhanceField(`#${o}`,!1,"local_ai_content/course_search",p("selector_coursesearch"),!1,!0,p("selector_coursesearch_nocourse")),h(e).on("change",()=>{const t=e.selectedOptions.item(0);i.current(t===null||t.value===""?null:{id:Number(t.value),name:t.text})}))})(),()=>{m=!0,u.replaceChildren()}},[o,n,l,s]),S("div",{className:"mb-3",children:[r("label",{className:"form-label",htmlFor:o,children:r(y,{identifier:"selector_course",component:v})}),r("div",{ref:a})]})}export{q as CourseAutocomplete};
