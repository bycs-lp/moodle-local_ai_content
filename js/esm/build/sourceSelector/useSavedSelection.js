import{useRef as u,useState as f}from"react";import{loadSourceSelection as S,saveSelection as d}from"./dataManager";import{useSelectionEditor as m}from"./useSelectionEditor";/**
 * React hook editing the source selection of a context and saving it via the REST API, used by the selector in a modal and
 * the selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useSavedSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function y(o,i){const e=m(o,i),[a,t]=f(!1),r=u(!1),s=async()=>{const n=e.getDraft();e.setError(null),t(!0),r.current=!0;try{return await d(o,[...n.selection].map(([l,c])=>({id:l,mode:c}))),e.commit(n),!0}catch{return e.showError("selector_saveerror"),S(o,!0).catch(()=>{}),!1}finally{r.current=!1,t(!1)}};return{editor:{...e,refresh(){r.current||e.refresh()}},saving:a,save:s}}export{y as useSavedSelection};
