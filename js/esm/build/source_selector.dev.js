var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * React component for selecting sources for a given context.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search").
 *
 * @module     local_ai_content/source_selector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useState } from "react";
import { createPortal } from "react-dom";
import { ImportFlow } from "./source_selector/import_flow";
import { MainView } from "./source_selector/main_view";
import { useSelection } from "./source_selector/use_selection";
import { COMPONENT, pluginString, StringsProvider } from "./strings";
import { useModal } from "./use_modal";
import MoodleString from "@moodle/lms/core/String";
function SourceSelector(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(SourceSelectorContent, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
    lineNumber: 58,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
    lineNumber: 57,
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
  const hasOutdatedSelection = state.listedSources.some((source) => source.outdated && state.selection.has(source.id));
  const launcherTitle = hasOutdatedSelection ? `${use(pluginString("selector_launcher"))} \u2013 ${use(pluginString("selectedsourcesoutdated"))}` : use(pluginString("selector_launcher"));
  const openSelectorModal = /* @__PURE__ */ __name(async () => {
    if (modal.isOpen()) {
      return;
    }
    state.refresh();
    await modal.open({
      title: await pluginString("selector_launcher"),
      onShown() {
        setIsModalOpen(true);
      },
      onHidden() {
        setIsModalOpen(false);
      }
    });
  }, "openSelectorModal");
  const renderSelectorContent = /* @__PURE__ */ __name(() => {
    if (state.loading) {
      return /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_loading", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
        lineNumber: 103,
        columnNumber: 48
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
        lineNumber: 103,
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
          fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
          lineNumber: 108,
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
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
        lineNumber: 120,
        columnNumber: 13
      },
      this
    );
  }, "renderSelectorContent");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: "btn btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher",
        title: launcherTitle,
        "aria-label": launcherTitle,
        onClick: () => {
          void openSelectorModal();
        },
        children: [
          /* @__PURE__ */ jsxDEV("i", { className: "fa fa-paperclip", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
            lineNumber: 144,
            columnNumber: 17
          }, this),
          hasOutdatedSelection && /* @__PURE__ */ jsxDEV(
            "i",
            {
              className: "fa fa-exclamation-triangle local_ai_content-source-selector-outdated",
              "aria-hidden": "true"
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
              lineNumber: 146,
              columnNumber: 21
            },
            this
          )
        ]
      },
      void 0,
      true,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
        lineNumber: 135,
        columnNumber: 13
      },
      this
    ),
    isModalOpen && modal.bodyRoot && createPortal(renderSelectorContent(), modal.bodyRoot)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector.tsx",
    lineNumber: 134,
    columnNumber: 9
  }, this);
}
__name(SourceSelectorContent, "SourceSelectorContent");
export {
  SourceSelector as default
};
//# sourceMappingURL=source_selector.dev.js.map
