import{COMPONENT as s}from"../strings";import p from"@moodle/lms/core/fetch";import{getString as o}from"@moodle/lms/core/stringUtils";/**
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
 */const c=1e3,d=async(i,t,e)=>{const n=document.querySelector(i),a=t.trim(),m=Number(n.dataset.minsearchlength);try{if(n.dataset.searchall==="1"&&a.length<m){e(await o("selector_coursesearch_minlength",s,m));return}const r=await(await p.performGet(s,`contexts/${n.dataset.contextid}/source-selections/importable-courses`,{params:{search:a,pagesize:String(c)}})).json();r.pagination.totalItems>c?e(await o("selector_coursesearch_toomany",s,r.pagination.totalItems)):r.items.length===0&&a===""?e(await o("selector_nocourses",s)):e(r.items)}catch{e(await o("selector_loadcourseserror",s))}},f=(i,t)=>typeof t=="string"?t:t.map(e=>({value:e.id,label:`${e.name} (${e.shortName})`}));export{f as processResults,d as transport};
