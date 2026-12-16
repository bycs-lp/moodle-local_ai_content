import{useEffect as f,useRef as m}from"react";import{closeModal as u,openReactModal as p}from"./modal";import{StringButton as S}from"./sourceSelector/Common";import{confirmUnsavedChanges as M}from"./sourceSelector/confirmUnsavedChanges";import{SaveActions as v}from"./sourceSelector/SaveActions";import{SelectorPanel as g}from"./sourceSelector/SelectorPanel";import{useSavedSelection as y}from"./sourceSelector/useSavedSelection";import{pluginString as C,StringsProvider as h}from"./strings";import{jsx as i}from"react/jsx-runtime";/**
 * The source selector in a modal, opened by any button of a page. The selection is saved via the REST API.
 *
 * AMD modules open it with openSourceSelectorModal() of local_ai_content/source_selector.
 *
 * @module     local_ai_content/SourceSelectorModal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function P({contextId:t,defaultMode:c,modal:r,onCloseRequestChange:l}){const{editor:e,saving:n,save:a}=y(t,c),d=m(!1),s=async()=>{if(e.changed){if(d.current)return;d.current=!0;let o;try{o=await M({canSave:!0})}finally{d.current=!1}if(o==="cancel"||o==="save"&&!await a())return}await u(r)};return f(()=>{l(()=>e.changed?(s(),!1):!0)}),i(g,{editor:e,locked:n,onClose:()=>{s()},actions:i(v,{saving:n,changed:e.changed,cancelButton:i(S,{variant:"secondary",identifier:"cancel",component:"core",disabled:n,onClick:()=>{s()}}),onSave:()=>{a().then(async o=>(o&&await u(r),o))}})})}function b(t){return i(h,{children:i(P,{...t})})}const E=async(t,{defaultMode:c="search"}={})=>{let r=()=>!0;const l=await C("selector_title");return new Promise(e=>{p({title:l,frameless:!0,onCloseRequest:()=>r(),onHidden(){e()}},b,n=>({contextId:t,defaultMode:c,modal:n,onCloseRequestChange(a){r=a}}))})};export{E as openSourceSelectorModal};
