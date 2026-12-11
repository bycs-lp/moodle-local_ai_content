var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Modal form choosing the file of a document with the Moodle file picker.
 *
 * The file picker checks the upload limits, the file types and runs the virus scan; it offers all repositories of the
 * user. The form only uploads the file into a draft area, the document dialog sends the draft item id to the REST API.
 *
 * @module     local_ai_content/sourceManager/chooseDocumentFile
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { pluginString } from "../strings";
import { requireAsync } from "@moodle/lms/core/amd";
import Pending from "@moodle/lms/core/pending";
const chooseDocumentFile = /* @__PURE__ */ __name(async (contextId, returnFocus, onChosen) => {
  const pending = new Pending("local_ai_content/chooseDocumentFile:open");
  try {
    const ModalFormModule = await requireAsync("core_form/modalform");
    const form = new ModalFormModule({
      formClass: String.raw`local_ai_content\form\document_file_form`,
      args: { contextid: contextId },
      modalConfig: { title: await pluginString("manager_documentfile_choose") },
      returnFocus
    });
    form.addEventListener(form.events.FORM_SUBMITTED, (event) => {
      onChosen(event.detail);
    });
    await form.show();
  } finally {
    pending.resolve();
  }
}, "chooseDocumentFile");
export {
  chooseDocumentFile
};
//# sourceMappingURL=chooseDocumentFile.dev.js.map
