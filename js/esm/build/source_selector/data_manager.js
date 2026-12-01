import m from"@moodle/lms/core/fetch";/**
 * Data manager for the source selection of contexts.
 *
 * Single source of truth for the selected sources of a context. ES modules are singletons, so React components
 * importing this module and legacy AMD modules using the shim local_ai_content/source_selector share the same state.
 *
 * @module     local_ai_content/source_selector/data_manager
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const u=new Map,S=new Map,i=new Map,p=new Map,l=new Map,s=e=>{const r=(typeof e=="string"?e.split(","):e).map(o=>Number(String(o).trim())).filter(o=>Number.isSafeInteger(o)&&o>0);return[...new Set(r)]},b=(e,t,r)=>{const o=s(t);i.set(e,o),p.set(e,r.filter(n=>o.includes(n)));for(const n of l.get(e)??[])n([...o])},f=async(e,t=!1)=>{const r=u.get(e);if(r&&!t)return r;const o=m.performGet("local_ai_content",`contexts/${e}/source-selections`).then(async n=>n.json()).then(n=>{const c={globalDocuments:n.globalDocuments,courseActivities:n.courseActivities,courseDocuments:n.courseDocuments,externalSources:n.externalSources,courseSections:n.courseSections,selectedSourceIds:s(n.selectedSourceIds),fullSourceIds:s(n.fullSourceIds),canSelect:n.canSelect,fullContentWarnChars:n.fullContentWarnChars,fullContentTotalWarnChars:n.fullContentTotalWarnChars};return b(e,c.selectedSourceIds,c.fullSourceIds),c}).catch(n=>{throw u.delete(e),n});return u.set(e,o),o},C=async e=>(i.has(e)||await f(e),[...i.get(e)]),h=async(e,t,r)=>{const o=s(t),n=s(r??p.get(e)??[]).filter(d=>o.includes(d));b(e,o,n);const a=(S.get(e)??Promise.resolve()).catch(()=>{}).then(async()=>m.performPut("local_ai_content",`contexts/${e}/source-selections`,{body:{selectedSourceIds:o.join(","),fullSourceIds:n.join(",")}})).then(()=>{u.delete(e)});return S.set(e,a),a},y=(e,t)=>{const r=l.get(e)??new Set;return r.add(t),l.set(e,r),()=>{r.delete(t),r.size===0&&l.delete(e)}};export{C as getSelectedSourceIds,f as loadSourceSelection,s as parseSourceIds,h as saveSelectedSourceIds,y as subscribe};
