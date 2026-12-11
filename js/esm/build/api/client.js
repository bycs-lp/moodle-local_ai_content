import{COMPONENT as i}from"../strings";import a from"@moodle/lms/core/fetch";/**
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class o extends Error{constructor(s,r){super(r);this.status=s;this.name="ApiError"}}const c=async t=>{try{const e=await t.json(),s=e.detail??e.message;if(s!==void 0&&s!=="")return new o(t.status,s)}catch{}return new o(t.status,t.statusText)},p=async(t,e,{params:s,body:r}={})=>{try{return await a.request(i,e,{method:t,params:s,body:r})}catch(n){throw n instanceof Response?await c(n):n}},g=async(t,e,s={})=>(await p(t,e,s)).json(),m=500,d=async(t,e={})=>{const s=[];for(let r=1;;r++){const n=await g("GET",t,{params:{...e,page:String(r),pagesize:String(m)}});if(s.push(...n.items),n.items.length===0||r*n.pagination.pageSize>=n.pagination.totalItems)return s}};export{o as ApiError,g as request,d as requestAllItems,p as send};
