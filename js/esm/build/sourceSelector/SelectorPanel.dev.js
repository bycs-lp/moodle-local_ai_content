var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The views of the source selector, independent of where it is shown and how the selection is saved.
 *
 * @module     local_ai_content/sourceSelector/SelectorPanel
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  use,
  useId,
  useState
} from "react";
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
function SelectorPanel({ editor, locked = false, actions, onClose }) {
  const [view, setView] = useState("main");
  const [navigated, setNavigated] = useState(false);
  const [filter, setFilter] = useState("");
  const idPrefix = useId();
  const closeLabel = use(getString("closebuttontitle", "core"));
  const { loading, sources } = editor;
  const documentPreview = useDocumentPreview(editor.contextId);
  const previewDocument = /* @__PURE__ */ __name((source) => {
    documentPreview.open(source.id, source.name);
  }, "previewDocument");
  const changeView = /* @__PURE__ */ __name((next) => {
    if (view === "manage") {
      editor.refresh();
    }
    setNavigated(true);
    setView(next);
  }, "changeView");
  const renderView = /* @__PURE__ */ __name(() => {
    if (!loading && view === "import") {
      return /* @__PURE__ */ jsxDEV(
        ImportView,
        {
          editor,
          locked,
          idPrefix,
          onBack: () => {
            changeView("main");
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 92,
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
            lineNumber: 108,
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
              lineNumber: 110,
              columnNumber: 25
            },
            this
          ),
          children: /* @__PURE__ */ jsxDEV(ManageView, { contextId: editor.contextId }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 117,
            columnNumber: 21
          }, this)
        },
        "manage",
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 105,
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
          lineNumber: 126,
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
        lineNumber: 123,
        columnNumber: 13
      },
      this
    );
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
            lineNumber: 137,
            columnNumber: 21
          },
          this
        ),
        navigation,
        footer: !loading && sources.canSelect ? actions : void 0,
        children: loading ? /* @__PURE__ */ jsxDEV("div", { className: "text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_loading", component: COMPONENT }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 147,
          columnNumber: 51
        }, this) }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
          lineNumber: 147,
          columnNumber: 23
        }, this) : /* @__PURE__ */ jsxDEV(
          MainView,
          {
            editor,
            locked,
            idPrefix,
            filter,
            onFilterChange: setFilter,
            onAddSource: () => {
              editor.setError(null);
              changeView("import");
            },
            onPreviewDocument: previewDocument
          },
          void 0,
          false,
          {
            fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
            lineNumber: 149,
            columnNumber: 25
          },
          this
        )
      },
      "main",
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/SelectorPanel.tsx",
        lineNumber: 134,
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
          lineNumber: 169,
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
      lineNumber: 167,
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
