import{COMPONENT as o}from"../strings";import{getImportableCourses as p}from"../api/selection";import{getString as s}from"@moodle/lms/core/stringUtils";/**
 * Ajax handler of core/form-autocomplete searching the courses to add sources from.
 *
 * Used through the AMD module local_ai_content/course_search, as core/form-autocomplete loads its ajax handler with
 * RequireJS. The select element carries the context id (data-contextid).
 *
 * @module     local_ai_content/source_selector/course_search
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const n=1e3,u=async(i,e,t)=>{const m=document.querySelector(i),a=e.trim();try{const r=await p(Number(m.dataset.contextid),a,n);r.pagination.totalItems>n?t(await s("selector_coursesearch_toomany",o,r.pagination.totalItems)):r.items.length===0&&a===""?t(await s("selector_nocourses",o)):t(r.items)}catch{t(await s("selector_loadcourseserror",o))}},d=(i,e)=>typeof e=="string"?e:e.map(t=>({value:t.id,label:`${t.name} (${t.shortName})`}));export{d as processResults,u as transport};
