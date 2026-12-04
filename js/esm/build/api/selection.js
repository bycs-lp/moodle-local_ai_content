import{request as s,requestAllItems as c,send as n}from"./client";/**
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/source_selector/data_manager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const i=async e=>s("GET",`contexts/${e}/source-selection`),l=async(e,o)=>{await n("PUT",`contexts/${e}/source-selection`,{body:{selectedSources:o}})},m=async(e,o,t)=>s("GET",`contexts/${e}/importable-courses`,{params:{search:o,pagesize:String(t),sort:"fullname"}}),p=async(e,o)=>{const t=await c(`contexts/${e}/importable-sources`,{sourcecourseid:String(o)});return{courseActivities:t.filter(r=>r.sourceType==="module"),courseDocuments:t.filter(r=>r.sourceType!=="module")}};export{m as getImportableCourses,p as getImportableSources,i as getSourceSelection,l as saveSourceSelection};
