import{useRef as c}from"react";import{confirmUnsavedChanges as a}from"./sourceSelector/confirmUnsavedChanges";import{SelectorPanel as l}from"./sourceSelector/SelectorPanel";import{useSelection as d}from"./sourceSelector/useSelection";import{useUnsavedChangesGuard as f}from"./sourceSelector/useUnsavedChangesGuard";import{COMPONENT as m,StringsProvider as u}from"./strings";import{jsx as e}from"react/jsx-runtime";/**
 * React component selecting the sources of a context, embedded into the page instead of a modal.
 *
 * Like {@link module:local_ai_content/SourceSelector} it saves the selection of the context via the REST API, so other
 * plugins (e.g. a question generator) can embed it into their own pages.
 *
 * @module     local_ai_content/SourceSelectorInline
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function p(o){return e(u,{children:e(S,{...o})})}function S({contextId:o,defaultMode:i="search",skipSaveOnSubmit:s=!1}){const r=d(o,i),t=c(null);return f(t,r,!s),e("div",{ref:t,className:"local_ai_content-source-selector-inline border rounded",children:e(l,{state:r,cancelAction:{identifier:"selector_discard",component:m,requiresChanges:!0,onClick(){a({canSave:!1}).then(n=>(n==="discard"&&r.reset(),n))}}})})}export{p as default};
