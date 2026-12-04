import{useEffect as i,useRef as t,useState as f}from"react";import{closeModal as l,openModal as p}from"./modal";/**
 * React hook managing a Moodle core modal with React content.
 *
 * @module     local_ai_content/use_modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function y(){const[a,u]=f(null),e=t(null),n=t(!1),o=t(!1),d=async c=>{if(!(n.current||e.current)){n.current=!0;try{const r=await p({...c,onHidden(){c.onHidden?.(),u(null),e.current=null}});if(o.current){await l(r.modal);return}e.current=r.modal,u(r.bodyRoot)}finally{n.current=!1}}},s=async()=>{e.current&&await l(e.current)};return i(()=>(o.current=!1,()=>{o.current=!0,e.current&&(l(e.current),e.current=null)}),[]),{bodyRoot:a,open:d,close:s,isOpen:()=>n.current||e.current!==null}}export{y as useModal};
