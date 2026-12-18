import{request as s,requestAllItems as o}from"./client";/**
 * REST calls indexing sources and reading their index.
 *
 * @module     local_ai_content/api/indexing
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const x=async(e,t)=>(await s("POST",`contexts/${e}/index-states`,{body:{sourceIds:t}})).indexStates,d=async e=>o(`contexts/${e}/index-states`),a=async(e,t,n)=>s("GET",`contexts/${e}/sources/${t}/indexed-chunks`,{params:{page:String(n)}});export{d as getIndexStates,a as getIndexedChunks,x as indexSources};
