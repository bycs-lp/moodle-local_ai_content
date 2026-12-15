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
 */const n=async e=>o(e),s=async()=>o("core/modal_events"),r=async()=>o("core/templates"),l=async()=>o("core/notification"),i=async()=>o("core/toast"),a=async()=>o("core/ajax"),d=async()=>o("core/form-autocomplete"),m=async()=>o("jquery"),c=async()=>o("core_form/modalform");export{a as loadAjax,d as loadAutocomplete,m as loadJquery,n as loadModal,s as loadModalEvents,c as loadModalForm,l as loadNotification,r as loadTemplates,i as loadToast};
