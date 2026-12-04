import{requireAsync as d}from"@moodle/lms/core/amd";import{getString as c}from"@moodle/lms/core/stringUtils";/**
 * Moodle core modals with a mount target for React content.
 *
 * @module     local_ai_content/modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const l="local_ai_content-modal-body",v=e=>{const o=document.createElement("span");return o.textContent=e,o.innerHTML},g=async e=>{const o=e.saveLabel!==void 0,r=await d(o?"core/modal_save_cancel":"core/modal_cancel"),a=await d("core/modal_events"),t=await r.create({title:v(e.title),body:"",large:!0,removeOnClose:!0,buttons:o?{save:e.saveLabel}:{cancel:await c("closebuttontitle","core")}}),n=t.getRoot();t.setBody(`<div data-region="${l}"></div>`);const i=n[0].querySelector(`[data-region="${CSS.escape(l)}"]`);return n.on(a.save,s=>{s.preventDefault(),e.onSave?.()}),e.onShown&&n.on(a.shown,e.onShown),e.onHidden&&n.on(a.hidden,e.onHidden),await t.show(),{modal:t,bodyRoot:i}},u=async e=>{await e.hide()};export{u as closeModal,v as escapeHtml,g as openModal};
