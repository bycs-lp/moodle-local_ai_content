import{useEffect as d,useRef as o}from"react";/**
 * Protection of the unsaved changes of a source selector embedded into a page.
 *
 * @module     local_ai_content/sourceSelector/useUnsavedChangesGuard
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const v=e=>e.current?.checkVisibility()??!1;function p(e,t,m){const b=o(t),a=o(t.changed),s=o(!1),r=o(!1);d(()=>{b.current=t,a.current=t.changed}),d(()=>{const n=u=>{a.current&&v(e)&&u.preventDefault()};return window.addEventListener("beforeunload",n),()=>{window.removeEventListener("beforeunload",n)}},[e]),d(()=>{const n=e.current?.closest("form");if(!m||n===null||n===void 0)return;const u=c=>{if(c.target!==n)return;if(s.current){s.current=!1;return}const{submitter:l}=c;if(l instanceof HTMLElement&&l.dataset.cancel!==void 0||!v(e))return;const{current:i}=b;!r.current&&!i.saving&&!i.changed||(c.preventDefault(),c.stopImmediatePropagation(),!(r.current||i.saving)&&(r.current=!0,i.save().then(f=>(r.current=!1,f?(a.current=!1,s.current=!0,n.requestSubmit(l),f):(e.current?.scrollIntoView({block:"nearest"}),f)))))};return document.addEventListener("submit",u,{capture:!0}),()=>{document.removeEventListener("submit",u,{capture:!0})}},[e,m])}export{p as useUnsavedChangesGuard};
