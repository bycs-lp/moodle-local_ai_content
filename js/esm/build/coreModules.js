import{requireAsync as o}from"@moodle/lms/core/amd";/**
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
 */const n=async e=>o(e),r=async()=>o("core/modal_events"),s=async()=>o("core/notification"),l=async()=>o("core/toast"),i=async()=>o("core/ajax"),a=async()=>o("core/form-autocomplete"),d=async()=>o("jquery"),c=async()=>o("core_form/modalform");export{i as loadAjax,a as loadAutocomplete,d as loadJquery,n as loadModal,r as loadModalEvents,c as loadModalForm,s as loadNotification,l as loadToast};
