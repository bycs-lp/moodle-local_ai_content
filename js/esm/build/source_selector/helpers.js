import{matchesFilter as s}from"../source_ui";/**
 * Types and pure helpers of the source selector.
 *
 * @module     local_ai_content/source_selector/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const c=3e3,u=["full","search"],p={full:"fa-file-lines",search:"fa-magnifying-glass"},a=(o,t)=>o.modes.includes(t)?t:o.modes[0],S=o=>{if(o===null)return["selector_size_unknown",void 0];if(o<c)return["selector_size_lessthanpage",void 0];const t=Math.round(o/c);return t<=1?["selector_size_page",void 0]:["selector_size_pages",t]},m=(o,t,i=[])=>{if(!i.some(e=>t.some(n=>n.sectionId===e.id)))return{visible:t.filter(e=>s(o,e.name,e.typeName)),sectionsWithSources:[]};const r=i.map(e=>({section:e,sources:t.filter(n=>n.sectionId===e.id&&s(o,n.name,n.typeName,e.name))})).filter(e=>e.sources.length>0);return{visible:r.flatMap(e=>e.sources),sectionsWithSources:r}};export{u as MODES,p as MODE_ICONS,a as chooseMode,m as filterSources,S as getSizeString};
