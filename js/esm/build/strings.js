import{Suspense as s,use as c}from"react";import{loadAjax as l}from"./coreModules";import{cacheStrings as g,getString as p,getStrings as d}from"@moodle/lms/core/stringUtils";import{Fragment as f,jsx as o}from"react/jsx-runtime";/**
 * Preloading of the language strings used by the React UIs of this plugin.
 *
 * Wrap the root of a UI in StringsProvider once; afterwards every use(pluginString(...)) or use(getString(...)) of a
 * preloaded string resolves synchronously, without own Suspense boundaries or state per string.
 *
 * @module     local_ai_content/strings
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const t="local_ai_content",m=["actions","add","back","cancel","closebuttontitle","content","delete","description","loading","name","nextpage","pagea","pagedcontentnavigation","previouspage","required","save","savechanges","status"],u=async()=>{const e=await(await l()).call([{methodname:"core_get_component_strings",args:{component:t}}])[0];g(e.map(({stringid:r,string:i})=>({key:r,component:t,value:i})))};let a=null;const S=()=>(a??=Promise.all([u().catch(()=>null),d(m.map(n=>({key:n,component:"core"}))).catch(()=>null)]),a),k=(n,e)=>p(n,t,e);function P({children:n}){return c(S()),o(f,{children:n})}function x({children:n,fallback:e=null}){return o(s,{fallback:e,children:o(P,{children:n})})}export{t as COMPONENT,x as StringsProvider,k as pluginString};
