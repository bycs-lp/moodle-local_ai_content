import{COMPONENT as r}from"../strings";import{StringButton as i}from"./Common";import c from"@moodle/lms/core/String";import{Fragment as m,jsx as o,jsxs as s}from"react/jsx-runtime";/**
 * Buttons of the source selector variants saving the selection themselves (modal and page).
 *
 * @module     local_ai_content/sourceSelector/SaveActions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function f({saving:e,changed:t,onSave:n,cancelButton:a}){return s(m,{children:[e&&o("span",{className:"text-muted small me-auto",role:"status",children:o(c,{identifier:"selector_saving",component:r})}),a,o(i,{variant:"primary",identifier:"savechanges",component:"core",onClick:n,disabled:e||!t})]})}export{f as SaveActions};
