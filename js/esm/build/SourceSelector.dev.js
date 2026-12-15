var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * React component for selecting sources for a given context.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search").
 *
 * @module     local_ai_content/SourceSelector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  use,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@moodlehq/design-system";
import { confirmUnsavedChanges } from "./sourceSelector/confirmUnsavedChanges";
import { SelectorPanel } from "./sourceSelector/SelectorPanel";
import { useSelection } from "./sourceSelector/useSelection";
import { pluginString, StringsProvider } from "./strings";
import { useModal } from "./useModal";
function SourceSelector(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceSelectorContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 62,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 61,
    columnNumber: 9
  }, this);
}
__name(SourceSelector, "SourceSelector");
function SourceSelectorContent({ contextId, defaultMode = "search" }) {
  const state = useSelection(contextId, defaultMode);
  const modal = useModal();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const confirmingReference = useRef(false);
  const canSelect = state.loading || state.sources.canSelect;
  const launcherLabel = use(pluginString(canSelect ? "selector_launcher" : "selector_title_readonly"));
  const hasOutdatedSelection = canSelect && state.listedSources.some((source) => source.outdated && state.selection.has(source.id));
  const launcherTitle = hasOutdatedSelection ? `${launcherLabel} \u2013 ${use(pluginString("selectedsourcesoutdated"))}` : launcherLabel;
  const closeSelector = /* @__PURE__ */ __name(async () => {
    if (state.changed) {
      if (confirmingReference.current) {
        return;
      }
      confirmingReference.current = true;
      let decision;
      try {
        decision = await confirmUnsavedChanges({ canSave: true });
      } finally {
        confirmingReference.current = false;
      }
      if (decision === "cancel") {
        return;
      }
      if (decision === "save" && !await state.save()) {
        return;
      }
    }
    await modal.close();
  }, "closeSelector");
  const closeRequestReference = useRef(() => true);
  closeRequestReference.current = () => {
    if (!state.changed) {
      return true;
    }
    void closeSelector();
    return false;
  };
  const openSelectorModal = /* @__PURE__ */ __name(async () => {
    if (modal.isOpen()) {
      return;
    }
    state.refresh();
    await modal.open({
      title: await pluginString("selector_title"),
      // The content renders its own title and buttons.
      frameless: true,
      onCloseRequest() {
        return closeRequestReference.current();
      },
      onShown() {
        setIsModalOpen(true);
      },
      onHidden() {
        setIsModalOpen(false);
        state.reset();
      }
    });
  }, "openSelectorModal");
  const close = /* @__PURE__ */ __name(() => {
    void closeSelector();
  }, "close");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV(
      Button,
      {
        variant: "ghost",
        className: "btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",
        title: launcherTitle,
        "aria-label": launcherTitle,
        startIcon: /* @__PURE__ */ jsxDEV("i", { className: "fa fa-paperclip", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
          lineNumber: 170,
          columnNumber: 28
        }, this),
        endIcon: hasOutdatedSelection ? /* @__PURE__ */ jsxDEV("i", { className: "fa fa-exclamation-triangle local_ai_content-source-selector-outdated", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
          lineNumber: 172,
          columnNumber: 23
        }, this) : void 0,
        onClick: () => {
          void openSelectorModal();
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 165,
        columnNumber: 13
      },
      this
    ),
    isModalOpen && modal.bodyRoot && createPortal(
      /* @__PURE__ */ jsxDEV(
        SelectorPanel,
        {
          state,
          onClose: close,
          cancelAction: {
            identifier: "cancel",
            component: "core",
            requiresChanges: false,
            onClick: close
          },
          onSaved: () => {
            void modal.close();
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
          lineNumber: 180,
          columnNumber: 17
        },
        this
      ),
      modal.bodyRoot
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 163,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorContent, "SourceSelectorContent");
export {
  SourceSelector as default
};
//# sourceMappingURL=SourceSelector.dev.js.map
