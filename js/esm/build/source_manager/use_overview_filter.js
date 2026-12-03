import{useRef as p,useState as m}from"react";import{isFiltering as c}from"../source_ui";import{filterOverview as u,setIds as v}from"./helpers";/**
 * React hook keeping the filter and the expanded course sections of the source management.
 *
 * @module     local_ai_content/source_manager/use_overview_filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function x(i){const[l,r]=m(null),[s,d]=m(""),f=p(null),t=i.courseSections.map(e=>({section:e,rows:i.modules.filter(n=>n.sectionId===e.id)})).filter(e=>e.rows.length>0),o=l??new Set(t.filter(e=>t.length===1||e.rows.some(n=>n.enabled)).map(e=>e.section.id)),S=u(s,t,i);return{sectionsWithModules:t,expanded:o,filtered:S,changeFilter:e=>{if(d(e),c(e)){c(s)||(f.current=l);const n=u(e,t,i).visibleSections;r(new Set(n.map(g=>g.section.id)))}else c(s)&&r(f.current)},toggleSection:e=>{r(v(o,[e],!o.has(e)))}}}export{x as useOverviewFilter};
