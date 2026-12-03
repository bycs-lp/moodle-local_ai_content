var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Modal previewing the searchable text of a source page by page.
 *
 * @module     local_ai_content/source_manager/preview_dialog
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@moodlehq/design-system";
import { getIndexedChunks } from "../api/indexing";
import ContentPreview from "../content_preview";
import { COMPONENT, pluginString } from "../strings";
import { useModal } from "../use_modal";
import { errorMessage, isPreviewOutdated } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
function IndexedContentPreview({ preview, onPage }) {
  const { page, pageCount, content, error } = preview;
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    preview.outdated && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "preview_outdated", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
      lineNumber: 57,
      columnNumber: 54
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
      lineNumber: 57,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(ContentPreview, { content, error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
      lineNumber: 59,
      columnNumber: 13
    }, this),
    pageCount > 1 && /* @__PURE__ */ jsxDEV("div", { className: "d-flex align-items-center justify-content-between mt-2", children: [
      /* @__PURE__ */ jsxDEV(
        Button,
        {
          variant: "outline-secondary",
          label: use(getString("previous", "core")),
          disabled: page <= 1 || content === null,
          onClick: () => {
            onPage(page - 1);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
          lineNumber: 62,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("span", { className: "small text-muted", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "preview_page", component: COMPONENT, params: { page, pages: pageCount } }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
        lineNumber: 71,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
        lineNumber: 70,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(
        Button,
        {
          variant: "outline-secondary",
          label: use(getString("next", "core")),
          disabled: page >= pageCount || content === null,
          onClick: () => {
            onPage(page + 1);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
          lineNumber: 73,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
      lineNumber: 61,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
    lineNumber: 55,
    columnNumber: 9
  }, this);
}
__name(IndexedContentPreview, "IndexedContentPreview");
function usePreviewDialog(contextid) {
  const [preview, setPreview] = useState(null);
  const modal = useModal();
  const counterReference = useRef(0);
  const loadPage = /* @__PURE__ */ __name(async (sourceId, page) => {
    counterReference.current++;
    const requestId = counterReference.current;
    setPreview((current) => current && {
      ...current,
      page,
      content: null,
      error: null
    });
    let update;
    try {
      const { items, pagination } = await getIndexedChunks(contextid, sourceId, page);
      update = {
        content: items.map((item) => item.content).join(""),
        pageCount: Math.max(1, Math.ceil(pagination.totalItems / pagination.pageSize))
      };
    } catch (error_) {
      update = { error: await pluginString("preview_loaderror", errorMessage(error_)) };
    }
    if (requestId === counterReference.current) {
      setPreview((current) => current && { ...current, ...update });
    }
  }, "loadPage");
  const open = /* @__PURE__ */ __name(async (name, sourceId, state) => {
    setPreview({
      sourceId,
      page: 1,
      pageCount: 1,
      outdated: isPreviewOutdated(state),
      content: null,
      error: null
    });
    void loadPage(sourceId, 1);
    await modal.open({
      title: await pluginString("preview_title", name),
      onHidden() {
        counterReference.current++;
        setPreview(null);
      }
    });
  }, "open");
  return {
    open(name, sourceId, state) {
      void open(name, sourceId, state);
    },
    portal: preview !== null && modal.bodyRoot !== null && createPortal(
      /* @__PURE__ */ jsxDEV(
        IndexedContentPreview,
        {
          preview,
          onPage: (page) => {
            void loadPage(preview.sourceId, page);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/preview_dialog.tsx",
          lineNumber: 156,
          columnNumber: 13
        },
        this
      ),
      modal.bodyRoot
    )
  };
}
__name(usePreviewDialog, "usePreviewDialog");
export {
  usePreviewDialog
};
//# sourceMappingURL=preview_dialog.dev.js.map
