import{request as c,requestAllItems as s,send as n}from"./client";/**
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/sourceSelector/dataManager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const l=async(e,o)=>c("GET",`contexts/${e}/selectable-documents/${o}`),m=async e=>c("GET",`contexts/${e}/source-selection`),i=async(e,o)=>{await n("PUT",`contexts/${e}/source-selection`,{body:{selectedSources:o}})},a=async(e,o,t)=>c("GET",`contexts/${e}/importable-courses`,{params:{search:o,pagesize:String(t),sort:"fullname"}}),p=async(e,o)=>{const t=await s(`contexts/${e}/importable-sources`,{sourcecourseid:String(o)});return{courseActivities:t.filter(r=>r.sourceType==="module"),courseDocuments:t.filter(r=>r.sourceType!=="module")}};export{a as getImportableCourses,p as getImportableSources,l as getSelectableDocument,m as getSourceSelection,i as saveSourceSelection};
