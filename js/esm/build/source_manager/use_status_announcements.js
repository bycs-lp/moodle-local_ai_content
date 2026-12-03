import{useEffect as o,useRef as d,useState as l}from"react";import{pluginString as c}from"../strings";/**
 * React hook building the screen reader announcement of changed indexing states.
 *
 * @module     local_ai_content/source_manager/use_status_announcements
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const S=3,p=({modules:n,courseDocuments:a,globalDocuments:u})=>[...n.filter(e=>e.sourceId>0&&e.enabled&&e.indexState.hasIndex).map(e=>({id:e.sourceId,name:e.name,state:e.indexState})),...[...a,...u].filter(e=>e.enabled&&e.indexState.hasIndex).map(e=>({id:e.id,name:e.name,state:e.indexState}))];function x(n){const[a,u]=l(""),e=d(null);return o(()=>{const i=p(n),r=e.current;if(e.current=new Map(i.map(t=>[t.id,t.state.status])),r===null)return;const s=i.filter(t=>r.get(t.id)!==t.state.status);if(s.length===0)return;const m=s.length>S?[c("manager_statuschangedcount",s.length)]:s.map(async t=>c("manager_statuschanged",{name:t.name,status:t.state.statusLabel}));Promise.all(m).then(t=>{u(t.join(" "))})},[n]),a}export{x as useStatusAnnouncements};
