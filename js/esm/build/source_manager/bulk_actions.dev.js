var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Actions for the selected sources of the source management.
 *
 * @module     local_ai_content/source_manager/bulk_actions
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use } from "react";
import { Button } from "@moodlehq/design-system";
import { SelectedCount } from "../source_ui";
import { pluginString } from "../strings";
function BulkActions({
  count,
  total,
  shareCount,
  stopSharingCount,
  indexCount,
  showIndex,
  disabled,
  onShare,
  onStopSharing,
  onIndex
}) {
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: "sticky-bottom bg-body d-flex flex-wrap align-items-center gap-2 mt-3 p-2 border rounded shadow-sm",
      role: "region",
      "aria-label": use(pluginString("bulk_selectedcount", count)),
      children: [
        /* @__PURE__ */ jsxDEV(
          Button,
          {
            variant: "outline-secondary",
            label: use(pluginString("bulk_share")),
            disabled: disabled || shareCount === 0,
            onClick: onShare
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
            lineNumber: 56,
            columnNumber: 13
          },
          this
        ),
        /* @__PURE__ */ jsxDEV(
          Button,
          {
            variant: "outline-secondary",
            label: use(pluginString("bulk_stopsharing")),
            disabled: disabled || stopSharingCount === 0,
            onClick: onStopSharing
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
            lineNumber: 62,
            columnNumber: 13
          },
          this
        ),
        showIndex && /* @__PURE__ */ jsxDEV(
          Button,
          {
            variant: "outline-secondary",
            label: use(pluginString("bulk_index")),
            disabled: disabled || indexCount === 0,
            onClick: onIndex
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
            lineNumber: 69,
            columnNumber: 17
          },
          this
        ),
        /* @__PURE__ */ jsxDEV("span", { className: "ms-auto", children: /* @__PURE__ */ jsxDEV(SelectedCount, { selected: count, total }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
          lineNumber: 77,
          columnNumber: 17
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
          lineNumber: 76,
          columnNumber: 13
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/local/ai_content/js/esm/src/source_manager/bulk_actions.tsx",
      lineNumber: 51,
      columnNumber: 9
    },
    this
  );
}
__name(BulkActions, "BulkActions");
export {
  BulkActions
};
//# sourceMappingURL=bulk_actions.dev.js.map
