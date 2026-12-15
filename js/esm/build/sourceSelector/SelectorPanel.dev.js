var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * The views of the source selector, independent of whether it is shown in a modal or inline.
 *
 * @module     local_ai_content/sourceSelector/SelectorPanel
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useState } from "react";
import { CloseButton } from "@moodlehq/design-system";
import { COMPONENT } from "../strings";
import { StringButton } from "./Common";
import { ImportView } from "./ImportView";
import { MainView } from "./MainView";
import { ManageView } from "./ManageView";
import { BackButton, PanelFrame, PanelFrameContext } from "./PanelFrame";
import { useDocumentPreview } from "./useDocumentPreview";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
function SelectorActions({ state, cancelAction, onSave }) {
  const { saving, changed } = state;
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    saving && /* @__PURE__ */ jsxDEV("span", { className: "text-muted small me-auto", role: "status", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_saving", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
      lineNumber: 68,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
      lineNumber: 67,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(
      StringButton,
      {
        variant: "secondary",
        identifier: cancelAction.identifier,
        component: cancelAction.component,
        onClick: cancelAction.onClick,
        disabled: saving || cancelAction.requiresChanges && !changed
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
        lineNumber: 71,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      StringButton,
      {
        variant: "primary",
        identifier: "savechanges",
        component: "core",
        onClick: onSave,
        disabled: saving || !changed
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
        lineNumber: 78,
        columnNumber: 13
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
    lineNumber: 65,
    columnNumber: 9
  }, this);
}
__name(SelectorActions, "SelectorActions");
function SelectorPanel({ state, onClose, cancelAction, onSaved }) {
  const [view, setView] = useState("main");
  const [navigated, setNavigated] = useState(false);
  const [filter, setFilter] = useState("");
  const closeLabel = use(getString("closebuttontitle", "core"));
  const { loading, sources } = state;
  const documentPreview = useDocumentPreview(state.contextId);
  const previewDocument = /* @__PURE__ */ __name((source) => {
    documentPreview.open(source.id, source.name);
  }, "previewDocument");
  const changeView = /* @__PURE__ */ __name((next) => {
    if (view === "manage") {
      state.refresh();
    }
    setNavigated(true);
    setView(next);
  }, "changeView");
  const renderView = /* @__PURE__ */ __name(() => {
    if (!loading && view === "import") {
      return /* @__PURE__ */ jsxDEV(
        ImportView,
        {
          state,
          onBack: () => {
            changeView("main");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 130,
          columnNumber: 17
        },
        this
      );
    }
    if (!loading && view === "manage") {
      return /* @__PURE__ */ jsxDEV(
        PanelFrame,
        {
          title: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "managesourcespage", component: COMPONENT }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 144,
            columnNumber: 28
          }, this),
          navigation: /* @__PURE__ */ jsxDEV(
            BackButton,
            {
              onClick: () => {
                changeView("main");
              }
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
              lineNumber: 146,
              columnNumber: 25
            },
            this
          ),
          children: /* @__PURE__ */ jsxDEV(ManageView, { contextId: state.contextId }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 153,
            columnNumber: 21
          }, this)
        },
        "manage",
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 141,
          columnNumber: 17
        },
        this
      );
    }
    const navigation = !loading && sources.canManageSources && /* @__PURE__ */ jsxDEV(
      StringButton,
      {
        variant: "primary",
        identifier: "selector_managesources",
        endIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-right", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 162,
          columnNumber: 26
        }, this),
        onClick: () => {
          changeView("manage");
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
        lineNumber: 159,
        columnNumber: 13
      },
      this
    );
    let footer;
    if (!loading && sources.canSelect) {
      footer = /* @__PURE__ */ jsxDEV(
        SelectorActions,
        {
          state,
          cancelAction,
          onSave: () => {
            void state.save().then((saved) => {
              if (saved) {
                onSaved?.();
              }
              return saved;
            });
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 173,
          columnNumber: 17
        },
        this
      );
    }
    return /* @__PURE__ */ jsxDEV(
      PanelFrame,
      {
        title: /* @__PURE__ */ jsxDEV(
          MoodleString,
          {
            identifier: loading || sources.canSelect ? "selector_title" : "selector_title_readonly",
            component: COMPONENT
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 193,
            columnNumber: 21
          },
          this
        ),
        navigation,
        footer,
        children: loading ? /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_loading", component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 202,
          columnNumber: 51
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 202,
          columnNumber: 23
        }, this) : /* @__PURE__ */ jsxDEV(
          MainView,
          {
            state,
            filter,
            onFilterChange: setFilter,
            onAddSource: () => {
              state.setError(null);
              changeView("import");
            },
            onPreviewDocument: previewDocument
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 204,
            columnNumber: 25
          },
          this
        )
      },
      "main",
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
        lineNumber: 190,
        columnNumber: 13
      },
      this
    );
  }, "renderView");
  return /* @__PURE__ */ jsxDEV(
    PanelFrameContext,
    {
      value: {
        closeButton: onClose !== void 0 && /* @__PURE__ */ jsxDEV(CloseButton, { "aria-label": closeLabel, onClick: onClose }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 222,
          columnNumber: 55
        }, this),
        focusOnMount: navigated
      },
      children: [
        renderView(),
        documentPreview.portal
      ]
    },
    void 0,
    true,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
      lineNumber: 220,
      columnNumber: 9
    },
    this
  );
}
__name(SelectorPanel, "SelectorPanel");
export {
  SelectorPanel
};
//# sourceMappingURL=SelectorPanel.dev.js.map
