import{requireAsync as l}from"@moodle/lms/core/amd";import r from"@moodle/lms/core/pending";import{getString as m}from"@moodle/lms/core/stringUtils";/**
 * Moodle core modals with a mount target for React content.
 *
 * @module     local_ai_content/modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const i="local_ai_content-modal-body",M=e=>{const o=document.createElement("span");return o.textContent=e,o.innerHTML},p=async e=>{const o=new r("local_ai_content/modal:open");try{const{saveLabel:a}=e,s=await l(a===void 0?"core/modal_cancel":"core/modal_save_cancel"),d=await l("core/modal_events"),t=await s.create({title:M(e.title),body:"",large:!0,removeOnClose:!0,buttons:a===void 0?{cancel:await m("closebuttontitle","core")}:{save:a}}),n=t.getRoot();t.setBody(`<div data-region="${i}"></div>`);const c=n[0].querySelector(`[data-region="${CSS.escape(i)}"]`);return n.on(d.save,v=>{v.preventDefault(),e.onSave?.()}),e.onShown&&n.on(d.shown,e.onShown),e.onHidden&&n.on(d.hidden,e.onHidden),await t.show(),{modal:t,bodyRoot:c}}finally{o.resolve()}},w=async e=>{const o=new r("local_ai_content/modal:close");try{await e.hide()}finally{o.resolve()}};export{w as closeModal,M as escapeHtml,p as openModal};
