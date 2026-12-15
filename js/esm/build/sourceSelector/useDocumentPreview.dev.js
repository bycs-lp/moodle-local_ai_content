var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Modal previewing a document of the source selector: its description, the download link of its file and its text.
 *
 * @module     local_ai_content/sourceSelector/useDocumentPreview
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@moodlehq/design-system";
import { getSelectableDocument } from "../api/selection";
import ContentPreview from "../ContentPreview";
import { errorMessage } from "../sourceManager/helpers";
import { DocumentFileLink } from "../SourceUi";
import { pluginString } from "../strings";
import { useModal } from "../useModal";
function DocumentPreview({ document, error }) {
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    document !== null && document.description !== "" && /* @__PURE__ */ jsxDEV("p", { className: "mb-2", children: document.description }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 52,
      columnNumber: 66
    }, this),
    document?.fileName !== null && document?.fileName !== void 0 && document.fileUrl !== null && /* @__PURE__ */ jsxDEV("div", { className: "mb-2", children: /* @__PURE__ */ jsxDEV(DocumentFileLink, { name: document.fileName, url: document.fileUrl }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 54,
      columnNumber: 39
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 54,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(ContentPreview, { content: document?.content ?? null, error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 56,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
    lineNumber: 51,
    columnNumber: 9
  }, this);
}
__name(DocumentPreview, "DocumentPreview");
function DocumentPreviewButton({ name, onClick }) {
  const label = use(pluginString("preview_document_show", name));
  return /* @__PURE__ */ jsxDEV(
    Button,
    {
      variant: "outline-secondary",
      className: "flex-shrink-0",
      title: label,
      "aria-label": label,
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-magnifying-glass m-0", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
        lineNumber: 75,
        columnNumber: 24
      }, this),
      onClick
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 70,
      columnNumber: 9
    },
    this
  );
}
__name(DocumentPreviewButton, "DocumentPreviewButton");
function useDocumentPreview(contextId) {
  const [preview, setPreview] = useState(null);
  const modal = useModal();
  const counterReference = useRef(0);
  const open = /* @__PURE__ */ __name(async (sourceId, name) => {
    counterReference.current++;
    const requestId = counterReference.current;
    setPreview({ document: null, error: null });
    void (async () => {
      let update;
      try {
        update = { document: await getSelectableDocument(contextId, sourceId), error: null };
      } catch (error_) {
        update = { document: null, error: await pluginString("preview_loaderror", errorMessage(error_)) };
      }
      if (requestId === counterReference.current) {
        setPreview((current) => current && update);
      }
    })();
    await modal.open({
      title: await pluginString("preview_document_title", name),
      onHidden() {
        counterReference.current++;
        setPreview(null);
      }
    });
  }, "open");
  return {
    open(sourceId, name) {
      void open(sourceId, name);
    },
    portal: preview !== null && modal.bodyRoot !== null && createPortal(/* @__PURE__ */ jsxDEV(DocumentPreview, { ...preview }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceSelector/useDocumentPreview.tsx",
      lineNumber: 124,
      columnNumber: 77
    }, this), modal.bodyRoot)
  };
}
__name(useDocumentPreview, "useDocumentPreview");
export {
  DocumentPreviewButton,
  useDocumentPreview
};
//# sourceMappingURL=useDocumentPreview.dev.js.map
