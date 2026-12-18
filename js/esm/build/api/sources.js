import{request as c,send as n}from"./client";/**
 * REST calls managing the sources of a course.
 *
 * @module     local_ai_content/api/sources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const m=async e=>c("GET",`contexts/${e}/source-overview`),i=async(e,o,t,s)=>c("PATCH",`contexts/${e}/source-overview`,{body:{modules:o.map(r=>({cmId:r,enabled:s})),documents:t.map(r=>({id:r,enabled:s}))}}),a=async(e,o,t)=>{await n("POST",`contexts/${e}/sources`,{body:{scope:o,...t}})},p=async(e,o,t)=>{await n("PATCH",`contexts/${e}/sources/${o}`,{body:t})},v=async(e,o)=>{await n("DELETE",`contexts/${e}/sources/${o}`)};export{a as createDocument,v as deleteDocument,m as getSourceOverview,i as setSharing,p as updateDocument};
