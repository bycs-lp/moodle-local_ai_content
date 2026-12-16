import{useEffect as a,useState as p}from"react";import{serializeSelection as S}from"./sourceSelector/helpers";import{SelectorPanel as m}from"./sourceSelector/SelectorPanel";import{useSelectionEditor as f}from"./sourceSelector/useSelectionEditor";import{StringsProvider as v}from"./strings";import{jsx as t}from"react/jsx-runtime";/**
 * The source selector of the form element local_ai_content\form\source_selector_element.
 *
 * The selector saves nothing: it writes the edited selection as JSON into the hidden input of the form element, the form
 * validates it and saves it when it is processed.
 *
 * @module     local_ai_content/SourceSelectorField
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function b(o){return t(v,{children:t(P,{...o})})}function P({contextId:o,defaultMode:d,inputId:r,initialSelection:u}){const[s]=p(()=>new Map(u.map(e=>[e.id,e.mode]))),i=f(o,d,s),{loading:n,selection:c}=i;return a(()=>{if(n)return;const e=document.querySelector(`#${CSS.escape(r)}`),l=S(c);e.value!==l&&(e.value=l,e.dispatchEvent(new Event("change",{bubbles:!0})))},[r,n,c]),t("div",{className:"local_ai_content-source-selector-embedded border rounded",children:t(m,{editor:i})})}export{b as default};
