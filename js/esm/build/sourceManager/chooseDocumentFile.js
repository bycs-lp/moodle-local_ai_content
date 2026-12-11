import{pluginString as s}from"../strings";import{requireAsync as a}from"@moodle/lms/core/amd";import m from"@moodle/lms/core/pending";/**
 * Modal form choosing the file of a document with the Moodle file picker.
 *
 * The file picker checks the upload limits, the file types and runs the virus scan; it offers all repositories of the
 * user. The form only uploads the file into a draft area, the document dialog sends the draft item id to the REST API.
 *
 * @module     local_ai_content/sourceManager/chooseDocumentFile
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const g=async(e,n,t)=>{const i=new m("local_ai_content/chooseDocumentFile:open");try{const r=await a("core_form/modalform"),o=new r({formClass:String.raw`local_ai_content\form\document_file_form`,args:{contextid:e},modalConfig:{title:await s("manager_documentfile_choose")},returnFocus:n});o.addEventListener(o.events.FORM_SUBMITTED,l=>{t(l.detail)}),await o.show()}finally{i.resolve()}};export{g as chooseDocumentFile};
