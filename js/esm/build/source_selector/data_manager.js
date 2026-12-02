import l from"@moodle/lms/core/fetch";/**
 * Data manager for the source selection of contexts.
 *
 * Single source of truth for the selected sources of a context. ES modules are singletons, so React components
 * importing this module and legacy AMD modules using the shim local_ai_content/source_selector share the same state.
 *
 * @module     local_ai_content/source_selector/data_manager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const s=new Map,u=new Map,i=new Map,c=new Map,a=e=>{const o=(typeof e=="string"?e.split(","):e).map(t=>Number(String(t).trim())).filter(t=>Number.isSafeInteger(t)&&t>0);return[...new Set(o)]},m=(e,n)=>{i.set(e,n);const o=n.map(t=>t.id);for(const t of c.get(e)??[])t([...o])},S=async(e,n=!1)=>{const o=s.get(e);if(o&&!n)return o;const t=l.performGet("local_ai_content",`contexts/${e}/source-selections`).then(async r=>r.json()).then(r=>(m(e,r.selectedSources),r)).catch(r=>{throw s.delete(e),r});return s.set(e,t),t},d=async e=>(i.has(e)||await S(e),i.get(e).map(n=>n.id)),p=async(e,n)=>{m(e,n);const t=(u.get(e)??Promise.resolve()).catch(()=>{}).then(async()=>l.performPut("local_ai_content",`contexts/${e}/source-selections`,{body:{selectedSources:n}})).then(()=>{s.delete(e)});return u.set(e,t),t},g=async(e,n)=>{const o=new Map((i.get(e)??[]).map(t=>[t.id,t.mode]));return p(e,a(n).map(t=>({id:t,mode:o.get(t)??"search"})))},y=(e,n)=>{const o=c.get(e)??new Set;return o.add(n),c.set(e,o),()=>{o.delete(n),o.size===0&&c.delete(e)}};export{d as getSelectedSourceIds,S as loadSourceSelection,a as parseSourceIds,g as saveSelectedSourceIds,p as saveSelection,y as subscribe};
