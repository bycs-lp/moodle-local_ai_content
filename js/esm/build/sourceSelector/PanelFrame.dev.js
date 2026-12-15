var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Frame of the views of the source selector: title bar with the navigation, scrolling content and button bar.
 *
 * @module     local_ai_content/sourceSelector/PanelFrame
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {
  createContext,
  use,
  useEffect,
  useRef
} from "react";
import { StringButton } from "./Common";
const PanelFrameContext = createContext({ closeButton: null, focusOnMount: false });
function PanelFrame({ title, navigation, footer, children }) {
  const { closeButton, focusOnMount } = use(PanelFrameContext);
  const titleReference = useRef(null);
  const navigationReference = useRef(null);
  useEffect(() => {
    if (!focusOnMount) {
      return;
    }
    const navigationButton = navigationReference.current.firstElementChild;
    (navigationButton instanceof HTMLButtonElement ? navigationButton : titleReference.current).focus();
  }, [focusOnMount]);
  return /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-panel", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-header border-bottom p-3", children: [
      /* @__PURE__ */ jsxDEV("h2", { ref: titleReference, className: "h5 mb-0", tabIndex: -1, children: title }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
        lineNumber: 76,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center gap-2", children: [
        /* @__PURE__ */ jsxDEV("span", { ref: navigationReference, children: navigation }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
          lineNumber: 78,
          columnNumber: 21
        }, this),
        closeButton
      ] }, void 0, true, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
        lineNumber: 77,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
      lineNumber: 75,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-body p-3", children }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
      lineNumber: 82,
      columnNumber: 13
    }, this),
    footer !== void 0 && /* @__PURE__ */ jsxDEV("div", { className: "local_ai_content-source-selector-footer border-top p-3", children: footer }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
      lineNumber: 84,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
    lineNumber: 74,
    columnNumber: 9
  }, this);
}
__name(PanelFrame, "PanelFrame");
function BackButton({ onClick, disabled = false }) {
  return /* @__PURE__ */ jsxDEV(
    StringButton,
    {
      variant: "secondary",
      identifier: "back",
      component: "core",
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-left", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
        lineNumber: 102,
        columnNumber: 24
      }, this),
      onClick,
      disabled
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/PanelFrame.tsx",
      lineNumber: 98,
      columnNumber: 9
    },
    this
  );
}
__name(BackButton, "BackButton");
export {
  BackButton,
  PanelFrame,
  PanelFrameContext
};
//# sourceMappingURL=PanelFrame.dev.js.map
