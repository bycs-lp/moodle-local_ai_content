var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Button opening the source selector of a context in a modal, e.g. in the header of the AI chat.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search"). The button warns if a selected source is
 * outdated.
 *
 * @module     local_ai_content/SourceSelector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useRef, useState } from "react";
import { Button } from "@moodlehq/design-system";
import { ownSources } from "./sourceSelector/helpers";
import { useSelectableSources } from "./sourceSelector/useSelectableSources";
import { openSourceSelectorModal } from "./SourceSelectorModal";
import { pluginString, StringsProvider } from "./strings";
function SourceSelector(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceSelectorLauncher, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 54,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 53,
    columnNumber: 9
  }, this);
}
__name(SourceSelector, "SourceSelector");
const hasOutdatedSelection = /* @__PURE__ */ __name((loaded) => loaded !== null && [...ownSources(loaded.sources), ...loaded.externalSources].some((source) => source.outdated && loaded.selection.has(source.id)), "hasOutdatedSelection");
function SourceSelectorLauncher({ contextId, defaultMode = "search" }) {
  const [loaded, setLoaded] = useState(null);
  const { loading, sources, refresh } = useSelectableSources(contextId, {
    onLoaded: setLoaded,
    // The launcher only uses the sources for its warning, the selector shows the error.
    onError: /* @__PURE__ */ __name(() => void 0, "onError")
  });
  const openReference = useRef(false);
  const canSelect = loading || sources.canSelect;
  const launcherLabel = use(pluginString(canSelect ? "selector_launcher" : "selector_title_readonly"));
  const showOutdated = canSelect && hasOutdatedSelection(loaded);
  const launcherTitle = showOutdated ? `${launcherLabel} \u2013 ${use(pluginString("selectedsourcesoutdated"))}` : launcherLabel;
  const open = /* @__PURE__ */ __name(async () => {
    if (openReference.current) {
      return;
    }
    openReference.current = true;
    try {
      await openSourceSelectorModal(contextId, { defaultMode });
    } finally {
      openReference.current = false;
    }
    refresh();
  }, "open");
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      variant: "ghost",
      className: "btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",
      title: launcherTitle,
      "aria-label": launcherTitle,
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "fa fa-paperclip", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 118,
        columnNumber: 24
      }, this),
      endIcon: showOutdated ? /* @__PURE__ */ jsxDEV("i", { className: "fa fa-exclamation-triangle local_ai_content-source-selector-outdated", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 120,
        columnNumber: 19
      }, this) : void 0,
      onClick: () => {
        void open();
      }
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
      lineNumber: 113,
      columnNumber: 9
    },
    this
  );
}
__name(SourceSelectorLauncher, "SourceSelectorLauncher");
export {
  SourceSelector as default
};
//# sourceMappingURL=SourceSelector.dev.js.map
