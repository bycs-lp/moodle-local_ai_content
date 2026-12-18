import{SourceLabel as m}from"../SourceUi";import{COMPONENT as l}from"../strings";import{SelectorError as a}from"./Common";import{DocumentPreviewButton as p}from"./useDocumentPreview";import c from"@moodle/lms/core/String";import{jsx as o,jsxs as t}from"react/jsx-runtime";/**
 * Reduced view of the source selector for users who may not change the selection (e.g. students): only the sources the
 * AI uses with their description, for activities a link to the activity and for documents a preview.
 *
 * @module     local_ai_content/sourceSelector/SourceView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function S({sources:r,error:i,onPreviewDocument:n}){return t("div",{className:"local_ai_content-source-view",children:[r.length===0?o("p",{className:"text-muted mb-0",children:o(c,{identifier:"selector_readonly_none",component:l})}):o("ul",{className:"list-unstyled mb-0",children:r.map(e=>t("li",{className:"d-flex align-items-start gap-2 py-2 border-bottom",children:[o(m,{iconUrl:e.iconUrl,name:e.name,details:e.description,url:e.url}),e.sourceType==="document"&&o(p,{name:e.name,onClick:()=>{n(e)}})]},e.id))}),o(a,{error:i})]})}export{S as SourceView};
