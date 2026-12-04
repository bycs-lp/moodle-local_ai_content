import{request as n,send as s}from"./client";/**
 * REST calls managing the sources of a course.
 *
 * @module     local_ai_content/api/sources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const m=async e=>n("GET",`contexts/${e}/source-overview`),i=async(e,o,r,c)=>n("PATCH",`contexts/${e}/source-overview`,{body:{modules:o.map(t=>({cmId:t,enabled:c})),documents:r.map(t=>({id:t,enabled:c}))}}),a=async(e,o,r)=>{await s("POST",`contexts/${e}/sources`,{body:{scope:o,...r}})},v=async(e,o,r)=>{await s("PATCH",`contexts/${e}/sources/${o}`,{body:r})},b=async(e,o)=>{await s("DELETE",`contexts/${e}/sources/${o}`)};export{a as createDocument,b as deleteDocument,m as getSourceOverview,i as setSharing,v as updateDocument};
