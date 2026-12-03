import{request as r,send as t}from"./client";/**
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/source_selector/data_manager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const n=async e=>r("GET",`contexts/${e}/source-selections`),u=async(e,o)=>{await t("PUT",`contexts/${e}/source-selections`,{body:{selectedSources:o}})},m=async(e,o,s)=>r("GET",`contexts/${e}/source-selections/importable-courses`,{params:{search:o,pagesize:String(s)}}),i=async(e,o)=>r("GET",`contexts/${e}/source-selections/importable-sources`,{params:{sourceCourseId:String(o)}});export{m as getImportableCourses,i as getImportableSources,n as getSourceSelection,u as saveSourceSelection};
