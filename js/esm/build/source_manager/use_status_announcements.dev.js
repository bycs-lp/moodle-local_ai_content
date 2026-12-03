var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hook building the screen reader announcement of changed indexing states.
 *
 * @module     local_ai_content/source_manager/use_status_announcements
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { pluginString } from "../strings";
const MAX_NAMED_ANNOUNCEMENTS = 3;
const getStatusRows = /* @__PURE__ */ __name(({ modules, courseDocuments, globalDocuments }) => [
  ...modules.filter((row) => row.sourceId > 0 && row.enabled && row.indexState.hasIndex).map((row) => ({ id: row.sourceId, name: row.name, state: row.indexState })),
  ...[...courseDocuments, ...globalDocuments].filter((row) => row.enabled && row.indexState.hasIndex).map((row) => ({ id: row.id, name: row.name, state: row.indexState }))
], "getStatusRows");
function useStatusAnnouncements(payload) {
  const [announcement, setAnnouncement] = useState("");
  const previousReference = useRef(null);
  useEffect(() => {
    const rows = getStatusRows(payload);
    const previous = previousReference.current;
    previousReference.current = new Map(rows.map((row) => [row.id, row.state.status]));
    if (previous === null) {
      return;
    }
    const changed = rows.filter((row) => previous.get(row.id) !== row.state.status);
    if (changed.length === 0) {
      return;
    }
    const texts = changed.length > MAX_NAMED_ANNOUNCEMENTS ? [pluginString("manager_statuschangedcount", changed.length)] : changed.map(async (row) => pluginString("manager_statuschanged", { name: row.name, status: row.state.statusLabel }));
    void Promise.all(texts).then((result) => {
      setAnnouncement(result.join(" "));
    });
  }, [payload]);
  return announcement;
}
__name(useStatusAnnouncements, "useStatusAnnouncements");
export {
  useStatusAnnouncements
};
//# sourceMappingURL=use_status_announcements.dev.js.map
