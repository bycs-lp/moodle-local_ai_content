import{useCallback as f,useEffect as m,useRef as p,useState as b}from"react";import{loadSourceSelection as x}from"./dataManager";/**
 * React hook loading the selectable sources of a context and the selection stored for it.
 *
 * @module     local_ai_content/sourceSelector/useSelectableSources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const C={globalDocuments:[],courseActivities:[],courseDocuments:[],courseSections:[],canSelect:!1,canUseGlobalSources:!1,fullContentWarnChars:0,fullContentTotalWarnChars:0,canManageSources:!1},h=e=>{const{externalSources:o,selectedSources:t,...c}=e;return{sources:c,selection:new Map(t.map(r=>[r.id,r.mode])),externalSources:o}};function E(e,o){const[t,c]=b(C),[r,l]=b(!0),s=p(o);s.current=o;const n=p(0),a=f(u=>{const S=++n.current;u||l(!0),x(e,!0).then(i=>{if(S===n.current){const d=h(i);c(d.sources),s.current.onLoaded(d,u),l(!1)}return i}).catch(()=>{S===n.current&&(s.current.onError(),l(!1))})},[e]);return m(()=>{a(!1)},[a]),{loading:r,sources:t,refresh(){a(!0)}}}export{C as NO_SOURCES,E as useSelectableSources};
