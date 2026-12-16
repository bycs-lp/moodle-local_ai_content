import{useEffect as r}from"react";/**
 * Warning before leaving a page with unsaved changes of the source selector embedded into it.
 *
 * @module     local_ai_content/sourceSelector/useBeforeUnloadWarning
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function f(e){r(()=>{if(!e)return;const n=o=>{o.preventDefault()};return window.addEventListener("beforeunload",n),()=>{window.removeEventListener("beforeunload",n)}},[e])}export{f as useBeforeUnloadWarning};
