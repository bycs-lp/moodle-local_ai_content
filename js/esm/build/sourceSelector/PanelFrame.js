import{createContext as f,use as m,useEffect as p,useRef as s}from"react";import{StringButton as v}from"./Common";import{jsx as e,jsxs as o}from"react/jsx-runtime";/**
 * Frame of the views of the source selector: title bar with the navigation, scrolling content and button bar.
 *
 * @module     local_ai_content/sourceSelector/PanelFrame
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const N=f({closeButton:null,focusOnMount:!1});function R({title:t,navigation:n,footer:a,children:d}){const{closeButton:u,focusOnMount:c}=m(N),l=s(null),r=s(null);return p(()=>{if(!c)return;const i=r.current.firstElementChild;(i instanceof HTMLButtonElement?i:l.current).focus()},[c]),o("div",{className:"local_ai_content-source-selector-panel",children:[o("div",{className:"local_ai_content-source-selector-header border-bottom p-3",children:[e("h2",{ref:l,className:"h5 mb-0",tabIndex:-1,children:t}),o("div",{className:"d-flex align-items-center gap-2",children:[e("span",{ref:r,children:n}),u]})]}),e("div",{className:"local_ai_content-source-selector-body p-3",children:d}),a!==void 0&&e("div",{className:"local_ai_content-source-selector-footer border-top p-3",children:a})]})}function B({onClick:t,disabled:n=!1}){return e(v,{variant:"secondary",identifier:"back",component:"core",startIcon:e("i",{className:"icon fa fa-arrow-left","aria-hidden":"true"}),onClick:t,disabled:n})}export{B as BackButton,R as PanelFrame,N as PanelFrameContext};
