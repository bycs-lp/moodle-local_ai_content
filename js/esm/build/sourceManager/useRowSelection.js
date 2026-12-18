import{useState as a}from"react";import{isIndexable as D,setIds as b}from"./helpers";/**
 * React hook keeping the rows selected for bulk actions in the source management.
 *
 * @module     local_ai_content/sourceManager/useRowSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function x(n){const[o,c]=a(new Set),[l,d]=a(new Set),{modules:S,courseDocuments:I,globalDocuments:f}=n,r=[...I,...f].filter(e=>e.canEdit),i=S.filter(e=>o.has(e.cmId)),u=r.filter(e=>l.has(e.id)),m=[...i,...u.map(e=>({...e,sourceId:e.id}))],p=m.filter(e=>!("readable"in e)||e.readable).filter(e=>D(e.enabled,e.indexState,n.indexingAvailable)).map(e=>e.sourceId);return{selectedCmIds:o,selectedDocumentIds:l,editableDocuments:r,selectedModules:i,selectedDocuments:u,selectedRows:m,indexableSourceIds:p,selectModules(e,t){c(s=>b(s,e,t))},selectDocuments(e,t){d(s=>b(s,e,t))},clear(){c(new Set),d(new Set)}}}export{x as useRowSelection};
