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
 */const e="local_ai_content",m=["actions","add","back","cancel","closebuttontitle","content","delete","description","loading","name","nextpage","pagea","pagedcontentnavigation","previouspage","required","savechanges","status"],u=async()=>{const t=await(await l()).call([{methodname:"core_get_component_strings",args:{component:e}}])[0];g(t.map(({stringid:r,string:i})=>({key:r,component:e,value:i})))};let a=null;const S=()=>(a??=Promise.all([u().catch(()=>null),d(m.map(n=>({key:n,component:"core"}))).catch(()=>null)]),a),v=(n,t)=>p(n,e,t);function P({children:n}){return c(S()),o(f,{children:n})}function x({children:n,fallback:t=null}){return o(s,{fallback:t,children:o(P,{children:n})})}export{e as COMPONENT,x as StringsProvider,v as pluginString};
