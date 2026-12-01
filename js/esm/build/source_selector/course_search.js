import{COMPONENT as r}from"../strings";import p from"@moodle/lms/core/fetch";import{getString as o}from"@moodle/lms/core/stringUtils";/**
 * Ajax handler of core/form-autocomplete searching the courses to add sources from.
 *
 * Used through the AMD module local_ai_content/course_search, as core/form-autocomplete loads its ajax handler with
 * RequireJS. The select element carries the context id (data-contextid).
 *
 * @module     local_ai_content/source_selector/course_search
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const i=1e3,d=async(n,t,e)=>{const m=document.querySelector(n),a=t.trim();try{const s=await(await p.performGet(r,`contexts/${m.dataset.contextid}/source-selections/importable-courses`,{params:{search:a,pagesize:String(i)}})).json();s.pagination.totalItems>i?e(await o("selector_coursesearch_toomany",r,s.pagination.totalItems)):s.items.length===0&&a===""?e(await o("selector_nocourses",r)):e(s.items)}catch{e(await o("selector_loadcourseserror",r))}},f=(n,t)=>typeof t=="string"?t:t.map(e=>({value:e.id,label:`${e.name} (${e.shortName})`}));export{f as processResults,d as transport};
