import{useEffect as _,useRef as u}from"react";import{loadAutocomplete as g,loadJquery as h}from"../coreModules";import{COMPONENT as v,pluginString as m}from"../strings";import b from"@moodle/lms/core/pending";import y from"@moodle/lms/core/String";import{jsx as n,jsxs as C}from"react/jsx-runtime";/**
 * Course search field of the source selector, based on core/form-autocomplete.
 *
 * The design system has no autocomplete component yet, so the select element is created outside of React and enhanced
 * by core/form-autocomplete, which manages its options and the suggestions.
 *
 * @module     local_ai_content/sourceSelector/CourseAutocomplete
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function E({contextId:r,onChange:l}){const c=u(null),a=u(l);a.current=l;const o=`local_ai_content-course-search-${r}`;return _(()=>{const s=c.current,e=document.createElement("select");e.id=o,e.dataset.contextid=String(r),s.append(e);let i=!1;const d=new b("local_ai_content/CourseAutocomplete:enhance");return(async()=>{try{const[p,f]=await Promise.all([g(),h()]);if(i)return;await p.enhanceField(`#${o}`,!1,"local_ai_content/course_search",m("selector_coursesearch"),!1,!0,m("selector_coursesearch_nocourse")),f(e).on("change",()=>{const t=e.selectedOptions.item(0);a.current(t===null||t.value===""?null:{id:Number(t.value),name:t.text})})}finally{d.resolve()}})(),()=>{i=!0,s.replaceChildren()}},[o,r]),C("div",{className:"d-flex align-items-start gap-3 mb-3",children:[n("label",{className:"col-form-label flex-shrink-0",htmlFor:o,children:n(y,{identifier:"selector_course",component:v})}),n("div",{ref:c,className:"flex-grow-1 local_ai_content-course-search"})]})}export{E as CourseAutocomplete};
