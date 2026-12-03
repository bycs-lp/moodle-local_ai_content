import{useState as a}from"react";import{isIndexable as D,setIds as S}from"./helpers";/**
 * React hook keeping the rows selected for bulk actions in the source management.
 *
 * @module     local_ai_content/source_manager/use_row_selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function x(o){const[n,c]=a(new Set),[d,l]=a(new Set),{modules:b,courseDocuments:I,globalDocuments:f}=o,r=[...I,...f].filter(e=>e.canEdit),u=b.filter(e=>n.has(e.cmId)),m=r.filter(e=>d.has(e.id)),i=[...u,...m.map(e=>({...e,sourceId:e.id}))],p=i.filter(e=>D(e.enabled,e.indexState,o.indexingAvailable)).map(e=>e.sourceId);return{selectedCmIds:n,selectedDocumentIds:d,editableDocuments:r,selectedModules:u,selectedDocuments:m,selectedRows:i,indexableSourceIds:p,selectModules(e,t){c(s=>S(s,e,t))},selectDocuments(e,t){l(s=>S(s,e,t))},clear(){c(new Set),l(new Set)}}}export{x as useRowSelection};
