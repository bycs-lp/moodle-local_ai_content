import{useEffect as s,useRef as a,useState as c}from"react";import{closeModal as t,openModal as i}from"./modal";/**
 * React hook managing a Moodle core modal with React content.
 *
 * @module     local_ai_content/use_modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function m(){const[r,e]=c(null),o=a(null),d=async n=>{const l=await i({...n,onHidden(){n.onHidden?.(),e(null),o.current=null}});o.current=l.modal,e(l.bodyRoot)},u=async()=>{o.current&&await t(o.current)};return s(()=>()=>{o.current&&(t(o.current),o.current=null)},[]),{bodyRoot:r,open:d,close:u,isOpen:()=>o.current!==null}}export{m as useModal};
