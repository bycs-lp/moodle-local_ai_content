import{use as s,useRef as h,useState as g}from"react";import{Button as y}from"@moodlehq/design-system";import{ownSources as b}from"./sourceSelector/helpers";import{useSelectableSources as L}from"./sourceSelector/useSelectableSources";import{openSourceSelectorModal as _}from"./SourceSelectorModal";import{pluginString as u,StringsProvider as P}from"./strings";import{jsx as o}from"react/jsx-runtime";/**
 * Button opening the source selector of a context in a modal, e.g. in the header of the AI chat.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search"). The button warns if a selected source is
 * outdated.
 *
 * @module     local_ai_content/SourceSelector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function v(e){return o(P,{children:o(w,{...e})})}const M=e=>e!==null&&[...b(e.sources),...e.externalSources].some(t=>t.outdated&&e.selection.has(t.id));function w({contextId:e,defaultMode:t="search"}){const[i,d]=g(null),{loading:f,sources:p,refresh:S}=L(e,{onLoaded:d,onError:()=>{}}),r=h(!1),n=f||p.canSelect,c=s(u(n?"selector_launcher":"selector_title_readonly")),a=n&&M(i),l=a?`${c} \u2013 ${s(u("selectedsourcesoutdated"))}`:c,m=async()=>{if(!r.current){r.current=!0;try{await _(e,{defaultMode:t})}finally{r.current=!1}S()}};return o(y,{variant:"ghost",className:"btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",title:l,"aria-label":l,startIcon:o("i",{className:"fa fa-paperclip","aria-hidden":"true"}),endIcon:a?o("i",{className:"fa fa-exclamation-triangle local_ai_content-source-selector-outdated","aria-hidden":"true"}):void 0,onClick:()=>{m()}})}export{v as default};
