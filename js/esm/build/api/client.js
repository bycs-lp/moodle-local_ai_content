import{COMPONENT as i}from"../strings";import a from"@moodle/lms/core/fetch";/**
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */class o extends Error{constructor(s,e){super(e);this.status=s;this.name="ApiError"}}const c=async t=>{try{const r=await t.json();if(r.detail!==void 0&&r.detail!=="")return new o(t.status,r.detail)}catch{}return new o(t.status,t.statusText)},p=async(t,r,{params:s,body:e}={})=>{try{return await a.request(i,r,{method:t,params:s,body:e})}catch(n){throw n instanceof Response?await c(n):n}},m=async(t,r,s={})=>(await p(t,r,s)).json();export{o as ApiError,m as request,p as send};
