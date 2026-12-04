import{use as i,useState as a}from"react";import{createPortal as _}from"react-dom";import{Button as v}from"@moodlehq/design-system";import{ImportFlow as w}from"./source_selector/import_flow";import{MainView as P}from"./source_selector/main_view";import{useSelection as b}from"./source_selector/use_selection";import{COMPONENT as y,pluginString as n,StringsProvider as C}from"./strings";import{useModal as N}from"./use_modal";import O from"@moodle/lms/core/String";import{Fragment as F,jsx as e,jsxs as E}from"react/jsx-runtime";/**
 * React component for selecting sources for a given context.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search").
 *
 * @module     local_ai_content/source_selector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function I(o){return e(C,{children:e(x,{...o})})}function x({contextId:o,defaultMode:l="search"}){const t=b(o,l),r=N(),[p,s]=a(!1),[f,c]=a("main"),[S,h]=a(""),d=t.listedSources.some(u=>u.outdated&&t.selection.has(u.id)),m=d?`${i(n("selector_launcher"))} \u2013 ${i(n("selectedsourcesoutdated"))}`:i(n("selector_launcher")),g=async()=>{r.isOpen()||(t.refresh(),await r.open({title:await n("selector_launcher"),onShown(){s(!0)},onHidden(){s(!1)}}))},M=()=>t.loading?e("div",{className:"text-muted",children:e(O,{identifier:"selector_loading",component:y})}):f==="import"?e(w,{contextId:o,state:t,defaultMode:l,onClose:()=>{c("main")}}):e(P,{contextId:o,state:t,filter:S,onFilterChange:h,onAddSource:()=>{t.setError(null),c("import")}});return E(F,{children:[e(v,{variant:"ghost",className:"btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",title:m,"aria-label":m,startIcon:e("i",{className:"fa fa-paperclip","aria-hidden":"true"}),endIcon:d?e("i",{className:"fa fa-exclamation-triangle local_ai_content-source-selector-outdated","aria-hidden":"true"}):void 0,onClick:()=>{g()}}),p&&r.bodyRoot&&_(M(),r.bodyRoot)]})}export{I as default};
