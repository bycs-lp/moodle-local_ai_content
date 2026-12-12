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
  useEffect,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@moodlehq/design-system";
import { ImportFlow } from "./sourceSelector/ImportFlow";
import { MainView } from "./sourceSelector/MainView";
import { useSelection } from "./sourceSelector/useSelection";
import { escapeHtml } from "./modal";
import { COMPONENT, pluginString, StringsProvider } from "./strings";
import { useModal } from "./useModal";
import { requireAsync } from "@moodle/lms/core/amd";
import Pending from "@moodle/lms/core/pending";
import MoodleString from "@moodle/lms/core/String";
function SourceSelector(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceSelectorContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 78,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(SourceSelector, "SourceSelector");
function SourceSelectorContent({ contextId, defaultMode = "search" }) {
  const state = useSelection(contextId, defaultMode);
  const modal = useModal();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [view, setView] = useState("main");
  const [filter, setFilter] = useState("");
  const closeRequestReference = useRef(() => true);
  const confirmingReference = useRef(false);
  const hasOutdatedSelection = state.listedSources.some((source) => source.outdated && state.selection.has(source.id));
  const launcherTitle = hasOutdatedSelection ? `${use(pluginString("selector_launcher"))} \u2013 ${use(pluginString("selectedsourcesoutdated"))}` : use(pluginString("selector_launcher"));
  const openSelectorModal = /* @__PURE__ */ __name(async () => {
    if (modal.isOpen()) {
      return;
    }
    state.refresh();
    await modal.open({
      title: await pluginString("selector_launcher"),
      // The content renders its own save and cancel buttons.
      ownButtons: true,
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
  const saveSelection = /* @__PURE__ */ __name(async () => {
    if (await state.save()) {
      await modal.close();
    }
  }, "saveSelection");
  const confirmDiscard = /* @__PURE__ */ __name(async () => {
    const pending = new Pending("local_ai_content/SourceSelector:confirmdiscard");
    let decision;
    try {
      const notification = await requireAsync("core/notification");
      const modalEvents = await requireAsync("core/modal_events");
      const title = await pluginString("selector_discardchanges");
      const question = escapeHtml(await pluginString("selector_discardchanges_confirm"));
      const discardLabel = await pluginString("selector_discard");
      decision = new Promise((resolve) => {
        notification.deleteCancel(title, question, discardLabel, () => {
          resolve(true);
        }, () => {
          resolve(false);
        }).then((confirmation) => {
          confirmation.getRoot().on(modalEvents.hidden, () => {
            resolve(false);
          });
          return confirmation;
        }).catch(() => {
          resolve(false);
        });
      });
    } finally {
      pending.resolve();
    }
    return decision;
  }, "confirmDiscard");
  const cancelSelection = /* @__PURE__ */ __name(async () => {
    if (state.changed) {
      if (confirmingReference.current) {
        return;
      }
      confirmingReference.current = true;
      try {
        if (!await confirmDiscard()) {
          return;
        }
      } finally {
        confirmingReference.current = false;
      }
    }
    await modal.close();
  }, "cancelSelection");
  useEffect(() => {
    closeRequestReference.current = () => {
      if (!state.changed) {
        return true;
      }
      void cancelSelection();
      return false;
    };
  });
  const renderSelectorContent = /* @__PURE__ */ __name(() => {
    if (state.loading) {
      return /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_loading", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 212,
        columnNumber: 48
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 212,
        columnNumber: 20
      }, this);
    }
    if (view === "import") {
      return /* @__PURE__ */ jsxDEV(
        ImportFlow,
        {
          contextId,
          state,
          defaultMode,
          onClose: () => {
            setView("main");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
          lineNumber: 217,
          columnNumber: 17
        },
        this
      );
    }
    return /* @__PURE__ */ jsxDEV(
      MainView,
      {
        contextId,
        state,
        filter,
        onFilterChange: setFilter,
        onAddSource: () => {
          state.setError(null);
          setView("import");
        },
        onSave: () => {
          void saveSelection();
        },
        onClose: () => {
          void cancelSelection();
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
        lineNumber: 229,
        columnNumber: 13
      },
      this
    );
  }, "renderSelectorContent");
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
          lineNumber: 256,
          columnNumber: 28
        }, this),
        endIcon: hasOutdatedSelection ? /* @__PURE__ */ jsxDEV("i", { className: "fa fa-exclamation-triangle local_ai_content-source-selector-outdated", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
          lineNumber: 258,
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
        lineNumber: 251,
        columnNumber: 13
      },
      this
    ),
    isModalOpen && modal.bodyRoot && createPortal(renderSelectorContent(), modal.bodyRoot)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelector.tsx",
    lineNumber: 249,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorContent, "SourceSelectorContent");
export {
  SourceSelector as default
};
//# sourceMappingURL=SourceSelector.dev.js.map
