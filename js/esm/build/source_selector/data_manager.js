import{getSourceSelection as S,saveSourceSelection as a}from"../api/selection";/**
 * Data manager for the source selection of contexts.
 *
 * Single source of truth for the selected sources of a context. ES modules are singletons, so React components
 * importing this module and legacy AMD modules using the shim local_ai_content/source_selector share the same state.
 *
 * @module     local_ai_content/source_selector/data_manager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const s=new Map,u=new Map,c=new Map,i=new Map,l=e=>{const n=(typeof e=="string"?e.split(","):e).map(r=>Number(String(r).trim())).filter(r=>Number.isSafeInteger(r)&&r>0);return[...new Set(n)]},m=(e,t)=>{c.set(e,t);const n=t.map(r=>r.id);for(const r of i.get(e)??[])r([...n])},p=async(e,t=!1)=>{const n=s.get(e);if(n&&!t)return n;const r=S(e).then(o=>(m(e,o.selectedSources),o)).catch(o=>{throw s.delete(e),o});return s.set(e,r),r},v=async e=>(c.has(e)||await p(e),c.get(e).map(t=>t.id)),b=async(e,t)=>{m(e,t);const r=(u.get(e)??Promise.resolve()).catch(()=>{}).then(async()=>a(e,t)).then(()=>{s.delete(e)});return u.set(e,r),r},g=async(e,t)=>{const n=new Map((c.get(e)??[]).map(r=>[r.id,r.mode]));return b(e,l(t).map(r=>({id:r,mode:n.get(r)??"search"})))},f=(e,t)=>{const n=i.get(e)??new Set;return n.add(t),i.set(e,n),()=>{n.delete(t),n.size===0&&i.delete(e)}};export{v as getSelectedSourceIds,p as loadSourceSelection,l as parseSourceIds,g as saveSelectedSourceIds,b as saveSelection,f as subscribe};
