var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook keeping the rows selected for bulk actions in the source management.
 *
 * @module     local_ai_content/sourceManager/useRowSelection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { isIndexable, setIds } from "./helpers";
function useRowSelection(payload) {
  const [selectedCmIds, setSelectedCmIds] = useState(/* @__PURE__ */ new Set());
  const [selectedDocumentIds, setSelectedDocumentIds] = useState(/* @__PURE__ */ new Set());
  const { modules, courseDocuments, globalDocuments } = payload;
  const editableDocuments = [...courseDocuments, ...globalDocuments].filter((row) => row.canEdit);
  const selectedModules = modules.filter((row) => selectedCmIds.has(row.cmId));
  const selectedDocuments = editableDocuments.filter((row) => selectedDocumentIds.has(row.id));
  const selectedRows = [...selectedModules, ...selectedDocuments.map((row) => ({ ...row, sourceId: row.id }))];
  const indexableSourceIds = selectedRows.filter((row) => !("readable" in row) || row.readable).filter((row) => isIndexable(row.enabled, row.indexState, payload.indexingAvailable)).map((row) => row.sourceId);
  return {
    selectedCmIds,
    selectedDocumentIds,
    editableDocuments,
    selectedModules,
    selectedDocuments,
    selectedRows,
    indexableSourceIds,
    selectModules(ids, select) {
      setSelectedCmIds((current) => setIds(current, ids, select));
    },
    selectDocuments(ids, select) {
      setSelectedDocumentIds((current) => setIds(current, ids, select));
    },
    clear() {
      setSelectedCmIds(/* @__PURE__ */ new Set());
      setSelectedDocumentIds(/* @__PURE__ */ new Set());
    }
  };
}
__name(useRowSelection, "useRowSelection");
export {
  useRowSelection
};
//# sourceMappingURL=useRowSelection.dev.js.map
