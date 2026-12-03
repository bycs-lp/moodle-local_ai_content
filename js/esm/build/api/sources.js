import{request as t,send as s}from"./client";/**
 * REST calls managing the sources of a course.
 *
 * @module     local_ai_content/api/sources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const u=async e=>t("GET",`contexts/${e}/sources`),m=async(e,o,r,c)=>t("PATCH",`contexts/${e}/sources`,{body:{cmIds:o,documentIds:r,enabled:c}}),i=async(e,o,r)=>{await s("POST",`contexts/${e}/document-sources`,{body:{scope:o,...r}})},a=async(e,o,r)=>t("PATCH",`contexts/${e}/document-sources/${o}`,{body:r}),b=async(e,o)=>{await s("DELETE",`contexts/${e}/document-sources/${o}`)};export{i as createDocument,b as deleteDocument,u as getSources,m as setSharing,a as updateDocument};
