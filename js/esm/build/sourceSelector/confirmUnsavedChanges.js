import{closeModal as l,openModal as v}from"../modal";import{pluginString as a}from"../strings";/**
 * Dialog asking what to do with unsaved changes of the source selection.
 *
 * @module     local_ai_content/sourceSelector/confirmUnsavedChanges
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const g=["save","discard","cancel"],h=async({canSave:o})=>{let e=()=>{};const i=new Promise(n=>{e=n}),c=await a(o?"selector_unsavedchanges_confirm":"selector_discardchanges_confirm"),{modal:t,bodyRoot:d}=await v({title:await a("selector_unsavedchanges"),small:!0,footer:{template:"local_ai_content/unsaved_changes_footer",context:{cansave:o},onAction(n){const s=g.find(r=>r===n);s!==void 0&&(e(s),l(t))}},onHidden(){e("cancel")}});return d.textContent=c,i};export{h as confirmUnsavedChanges};
