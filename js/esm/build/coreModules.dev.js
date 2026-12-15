var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Typed loaders of the Moodle core AMD modules used by the plugin.
 *
 * The AMD modules are typed here: the declarations generated from their sources (typeof import('core/...')) lack the
 * inherited static create() of the modal classes and type most results as any. Only the parts used by the plugin are
 * declared.
 *
 * @module     local_ai_content/coreModules
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { requireAsync } from "@moodle/lms/core/amd";
const loadModal = /* @__PURE__ */ __name(async (type) => requireAsync(type), "loadModal");
const loadModalEvents = /* @__PURE__ */ __name(async () => requireAsync("core/modal_events"), "loadModalEvents");
const loadTemplates = /* @__PURE__ */ __name(async () => requireAsync("core/templates"), "loadTemplates");
const loadNotification = /* @__PURE__ */ __name(async () => requireAsync("core/notification"), "loadNotification");
const loadToast = /* @__PURE__ */ __name(async () => requireAsync("core/toast"), "loadToast");
const loadAjax = /* @__PURE__ */ __name(async () => requireAsync("core/ajax"), "loadAjax");
const loadAutocomplete = /* @__PURE__ */ __name(async () => requireAsync("core/form-autocomplete"), "loadAutocomplete");
const loadJquery = /* @__PURE__ */ __name(async () => requireAsync("jquery"), "loadJquery");
const loadModalForm = /* @__PURE__ */ __name(async () => requireAsync("core_form/modalform"), "loadModalForm");
export {
  loadAjax,
  loadAutocomplete,
  loadJquery,
  loadModal,
  loadModalEvents,
  loadModalForm,
  loadNotification,
  loadTemplates,
  loadToast
};
//# sourceMappingURL=coreModules.dev.js.map
