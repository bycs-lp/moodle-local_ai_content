import{StringButton as d}from"./sourceSelector/Common";import{confirmUnsavedChanges as c}from"./sourceSelector/confirmUnsavedChanges";import{SaveActions as s}from"./sourceSelector/SaveActions";import{SelectorPanel as l}from"./sourceSelector/SelectorPanel";import{useBeforeUnloadWarning as m}from"./sourceSelector/useBeforeUnloadWarning";import{useSavedSelection as f}from"./sourceSelector/useSavedSelection";import{StringsProvider as p}from"./strings";import{jsx as e}from"react/jsx-runtime";/**
 * The source selector of a context embedded into a page, saving the selection via the REST API with its own buttons.
 *
 * Mount it with the renderer method source_selector_page() of local_ai_content. Forms use the form element
 * local_ai_content\form\source_selector_element instead.
 *
 * @module     local_ai_content/SourceSelectorPage
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function v(r){return e(p,{children:e(u,{...r})})}function u({contextId:r,defaultMode:i="search"}){const{editor:o,saving:t,save:a}=f(r,i);return m(o.changed),e("div",{className:"local_ai_content-source-selector-embedded border rounded",children:e(l,{editor:o,locked:t,actions:e(s,{saving:t,changed:o.changed,cancelButton:e(d,{variant:"secondary",identifier:"selector_discard",disabled:t||!o.changed,onClick:()=>{c({canSave:!1}).then(n=>(n==="discard"&&o.reset(),n))}}),onSave:()=>{a()}})})})}export{v as default};
