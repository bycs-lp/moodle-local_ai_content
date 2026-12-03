import{use as i,useState as a}from"react";import{createPortal as _}from"react-dom";import{ImportFlow as w}from"./source_selector/import_flow";import{MainView as y}from"./source_selector/main_view";import{useSelection as P}from"./source_selector/use_selection";import{COMPONENT as v,pluginString as n,StringsProvider as C}from"./strings";import{useModal as N}from"./use_modal";import O from"@moodle/lms/core/String";import{Fragment as I,jsx as e,jsxs as p}from"react/jsx-runtime";/**
 * React component for selecting sources for a given context.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search").
 *
 * @module     local_ai_content/source_selector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function x(o){return e(C,{children:e(F,{...o})})}function F({contextId:o,defaultMode:l="search"}){const t=P(o,l),r=N(),[f,s]=a(!1),[S,c]=a("main"),[h,g]=a(""),d=t.listedSources.some(m=>m.outdated&&t.selection.has(m.id)),u=d?`${i(n("selector_launcher"))} \u2013 ${i(n("selectedsourcesoutdated"))}`:i(n("selector_launcher")),b=async()=>{r.isOpen()||(t.refresh(),await r.open({title:await n("selector_launcher"),onShown(){s(!0)},onHidden(){s(!1)}}))},M=()=>t.loading?e("div",{className:"text-muted",children:e(O,{identifier:"selector_loading",component:v})}):S==="import"?e(w,{contextId:o,state:t,defaultMode:l,onClose:()=>{c("main")}}):e(y,{contextId:o,state:t,filter:h,onFilterChange:g,onAddSource:()=>{t.setError(null),c("import")}});return p(I,{children:[p("button",{type:"button",className:"btn btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",title:u,"aria-label":u,onClick:()=>{b()},children:[e("i",{className:"fa fa-paperclip","aria-hidden":"true"}),d&&e("i",{className:"fa fa-exclamation-triangle local_ai_content-source-selector-outdated","aria-hidden":"true"})]}),f&&r.bodyRoot&&_(M(),r.bodyRoot)]})}export{x as default};
