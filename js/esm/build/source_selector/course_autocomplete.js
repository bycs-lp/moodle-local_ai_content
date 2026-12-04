import{useEffect as h,useRef as u}from"react";import{COMPONENT as v,pluginString as m}from"../strings";import{requireAsync as d}from"@moodle/lms/core/amd";import y from"@moodle/lms/core/pending";import _ from"@moodle/lms/core/String";import{jsx as r,jsxs as b}from"react/jsx-runtime";/**
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/source_selector/course_autocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function w({contextId:t,onChange:l}){const c=u(null),s=u(l);s.current=l;const o=`local_ai_content-course-search-${t}`;return h(()=>{const i=c.current,e=document.createElement("select");e.id=o,e.dataset.contextid=String(t),i.append(e);let a=!1;const p=new y("local_ai_content/course_autocomplete:enhance");return(async()=>{try{const[f,g]=await Promise.all([d("core/form-autocomplete"),d("jquery")]);if(a)return;await f.enhanceField(`#${o}`,!1,"local_ai_content/course_search",m("selector_coursesearch"),!1,!0,m("selector_coursesearch_nocourse")),g(e).on("change",()=>{const n=e.selectedOptions.item(0);s.current(n===null||n.value===""?null:{id:Number(n.value),name:n.text})})}finally{p.resolve()}})(),()=>{a=!0,i.replaceChildren()}},[o,t]),b("div",{className:"mb-3",children:[r("label",{className:"form-label",htmlFor:o,children:r(_,{identifier:"selector_course",component:v})}),r("div",{ref:c})]})}export{w as CourseAutocomplete};
