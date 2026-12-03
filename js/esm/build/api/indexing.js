import{request as t}from"./client";/**
 * REST calls indexing sources and reading their index.
 *
 * @module     local_ai_content/api/indexing
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const o=async e=>(await t("POST","source-indexes",{body:{sourceIds:e}})).items,d=async e=>t("GET",`contexts/${e}/index-states`),x=async(e,n,s)=>t("GET",`contexts/${e}/sources/${n}/indexed-chunks`,{params:{page:String(s)}});export{d as getIndexStates,x as getIndexedChunks,o as indexSources};
