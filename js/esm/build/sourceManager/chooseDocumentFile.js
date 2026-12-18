import{loadModalForm as r}from"../coreModules";import{pluginString as m}from"../strings";import d from"@moodle/lms/core/pending";/**
 * Modal form choosing the file of a document with the Moodle file picker.
 *
 * The file picker checks the upload limits, the file types and runs the virus scan; it offers all repositories of the
 * user. The form only uploads the file into a draft area, the document dialog sends the draft item id to the REST API.
 *
 * @module     local_ai_content/sourceManager/chooseDocumentFile
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const f=async(e,t,n)=>{const i=new d("local_ai_content/chooseDocumentFile:open");try{const l=await r(),o=new l({formClass:String.raw`local_ai_content\form\document_file_form`,args:{contextid:e},modalConfig:{title:await m("manager_documentfile_choose")},returnFocus:t});o.addEventListener(o.events.FORM_SUBMITTED,a=>{n(a.detail)}),await o.show()}finally{i.resolve()}};export{f as chooseDocumentFile};
