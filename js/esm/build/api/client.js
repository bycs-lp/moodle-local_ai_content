import{COMPONENT as i}from"../strings";import a from"@moodle/lms/core/fetch";/**
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class o extends Error{constructor(n,s){super(s);this.status=n;this.name="ApiError"}}const c=async t=>{try{const e=await t.json();if(e.detail!==void 0&&e.detail!=="")return new o(t.status,e.detail)}catch{}return new o(t.status,t.statusText)},p=t=>{throw typeof t=="string"?new o(0,t):t},g=async(t,e,{params:n,body:s}={})=>{try{return await a.request(i,e,{method:t,params:n,body:s}).catch(p)}catch(r){throw r instanceof Response?await c(r):r}},m=async(t,e,n={})=>(await g(t,e,n)).json(),u=500,w=async(t,e={})=>{const n=[];for(let s=1;;s++){const r=await m("GET",t,{params:{...e,page:String(s),pagesize:String(u)}});if(n.push(...r.items),r.items.length===0||s*r.pagination.pageSize>=r.pagination.totalItems)return n}};export{o as ApiError,m as request,w as requestAllItems,g as send};
