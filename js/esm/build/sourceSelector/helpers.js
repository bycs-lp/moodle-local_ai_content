import{isFiltering as u,matchesFilter as c}from"../filter";/**
 * Types and pure helpers of the source selector.
 *
 * @module     local_ai_content/sourceSelector/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const l=3e3,a=["full","search"],m={full:"fa-file-lines",search:"fa-magnifying-glass"},g=(e,o)=>e.modes.includes(o)?o:e.modes[0],S=(e,o,n,r)=>{const i=new Map(e);for(const t of o)n?i.has(t.id)||i.set(t.id,r(t)):i.delete(t.id);return i},f=(e,o,n)=>S(e,o,o.some(r=>!e.has(r.id)),n),O=e=>[...e.globalDocuments,...e.courseActivities,...e.courseDocuments],M=(e,o)=>`local_ai_content-source-selector-${e}-${o}`,x=e=>{if(e===null)return["selector_size_unknown",void 0];if(e<l)return["selector_size_lessthanpage",void 0];const o=Math.round(e/l);return o<=1?["selector_size_page",void 0]:["selector_size_pages",o]},p=(e,o,n=[])=>{if(!n.some(t=>o.some(s=>s.sectionId===t.id)))return{visible:o.filter(t=>c(e,t.name,t.typeName)),sectionsWithSources:[]};const i=n.map(t=>({section:t,sources:o.filter(s=>s.sectionId===t.id&&c(e,s.name,s.typeName,t.name))})).filter(t=>t.sources.length>0);return{visible:i.flatMap(t=>t.sources),sectionsWithSources:i}},h=(e,o)=>u(e)&&o.every(({sources:n,sections:r})=>p(e,n,r).visible.length===0);export{a as MODES,m as MODE_ICONS,g as chooseMode,p as filterSources,x as getSizeString,h as hasNoFilterMatch,O as ownSources,M as selectorElementId,S as setSelected,f as toggleAllSelected};
