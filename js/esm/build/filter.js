/**
 * Filtering of the listed sources by the text typed into the filter field.
 *
 * @module     local_ai_content/filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const s=(e,...o)=>{const r=o.join(" ").toLocaleLowerCase();return e.toLocaleLowerCase().split(/\s+/u).filter(t=>t!=="").every(t=>r.includes(t))},i=e=>e.trim()!=="";export{i as isFiltering,s as matchesFilter};
