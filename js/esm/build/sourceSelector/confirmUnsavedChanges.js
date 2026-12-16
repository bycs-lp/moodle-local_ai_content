import{closeModal as l,openReactModal as g}from"../modal";import{pluginString as r,StringsProvider as v}from"../strings";import{StringButton as s}from"./Common";import{jsx as o,jsxs as t}from"react/jsx-runtime";/**
 * Dialog asking what to do with unsaved changes of the source selection.
 *
 * @module     local_ai_content/sourceSelector/confirmUnsavedChanges
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function m({question:i,canSave:e,onDecide:n}){return t(v,{children:[o("p",{children:i}),t("div",{className:"d-flex justify-content-end gap-2",children:[o(s,{variant:"outline-danger",className:e?"me-auto":void 0,identifier:e?"selector_dontsave":"selector_discard",onClick:()=>{n("discard")}}),o(s,{variant:"secondary",identifier:"cancel",component:"core",onClick:()=>{n("cancel")}}),e&&o(s,{variant:"primary",identifier:"save",component:"core",onClick:()=>{n("save")}})]})]})}const h=async({canSave:i})=>{const e=await r(i?"selector_unsavedchanges_confirm":"selector_discardchanges_confirm"),n=await r("selector_unsavedchanges");return new Promise(a=>{g({title:n,small:!0,noFooter:!0,onHidden(){a("cancel")}},m,c=>({question:e,canSave:i,onDecide(d){a(d),l(c)}}))})};export{h as confirmUnsavedChanges};
