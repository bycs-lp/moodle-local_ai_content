import{lazy as n,Suspense as r}from"react";import t from"@moodle/lms/core/String";import{jsx as e}from"react/jsx-runtime";/**
 * View of the source selector embedding the source management of the course.
 *
 * @module     local_ai_content/sourceSelector/ManageView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const a=n(async()=>import("../SourceManager"));function d({contextId:o}){return e(r,{fallback:e("div",{className:"text-muted",children:e(t,{identifier:"loading"})}),children:e(a,{contextId:o,embedded:!0})})}export{d as ManageView};
