import{COMPONENT as i}from"../strings";import a from"@moodle/lms/core/fetch";/**
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class o extends Error{constructor(n,s){super(s);this.status=n;this.name="ApiError"}}const p=async t=>{try{const r=await t.json();if(r.detail!==void 0&&r.detail!=="")return new o(t.status,r.detail)}catch{}return new o(t.status,t.statusText)},c=async(t,r,{params:n,body:s}={})=>{try{return await a.request(i,r,{method:t,params:n,body:s})}catch(e){throw e instanceof Response?await p(e):e}},g=async(t,r,n={})=>(await c(t,r,n)).json(),m=500,d=async(t,r={})=>{const n=[];for(let s=1;;s++){const e=await g("GET",t,{params:{...r,page:String(s),pagesize:String(m)}});if(n.push(...e.items),e.items.length===0||s*e.pagination.pageSize>=e.pagination.totalItems)return n}};export{o as ApiError,g as request,d as requestAllItems,c as send};
