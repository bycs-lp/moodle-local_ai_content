import{use as e}from"react";import{Button as t}from"@moodlehq/design-system";import{SelectedCount as p}from"../source_ui";import{pluginString as n}from"../strings";import{jsx as o,jsxs as g}from"react/jsx-runtime";/**
 * Actions for the selected sources of the source management.
 *
 * @module     local_ai_content/source_manager/bulk_actions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function C({count:l,total:r,shareCount:i,stopSharingCount:d,indexCount:s,showIndex:u,disabled:a,onShare:b,onStopSharing:m,onIndex:c}){return g("div",{className:"sticky-bottom bg-body d-flex flex-wrap align-items-center gap-2 mt-3 p-2 border rounded shadow-sm",role:"region","aria-label":e(n("bulk_selectedcount",l)),children:[o(t,{variant:"outline-secondary",label:e(n("bulk_share")),disabled:a||i===0,onClick:b}),o(t,{variant:"outline-secondary",label:e(n("bulk_stopsharing")),disabled:a||d===0,onClick:m}),u&&o(t,{variant:"outline-secondary",label:e(n("bulk_index")),disabled:a||s===0,onClick:c}),o("span",{className:"ms-auto",children:o(p,{selected:l,total:r})})]})}export{C as BulkActions};
