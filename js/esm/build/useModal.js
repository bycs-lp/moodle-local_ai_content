import{useEffect as i,useRef as t,useState as f}from"react";import{closeModal as l,openModal as p}from"./modal";/**
 * React hook managing a Moodle core modal with React content.
 *
 * @module     local_ai_content/useModal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function y(){const[a,u]=f(null),e=t(null),o=t(!1),n=t(!1),d=async c=>{if(!(o.current||e.current)){o.current=!0;try{const r=await p({...c,onHidden(){c.onHidden?.(),u(null),e.current=null}});if(n.current){await l(r.modal);return}e.current=r.modal,u(r.bodyRoot)}finally{o.current=!1}}},s=async()=>{e.current&&await l(e.current)};return i(()=>(n.current=!1,()=>{n.current=!0,e.current&&(l(e.current),e.current=null)}),[]),{bodyRoot:a,open:d,close:s,isOpen:()=>o.current||e.current!==null}}export{y as useModal};
