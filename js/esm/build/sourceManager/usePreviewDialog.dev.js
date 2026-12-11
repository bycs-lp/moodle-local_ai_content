var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Modal previewing the searchable text of a source page by page.
 *
 * @module     local_ai_content/sourceManager/usePreviewDialog
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pagination } from "@moodlehq/design-system";
import { getIndexedChunks } from "../api/indexing";
import ContentPreview from "../ContentPreview";
import { COMPONENT, pluginString } from "../strings";
import { useModal } from "../useModal";
import { errorMessage, isPreviewOutdated } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
function IndexedContentPreview({ preview, onPage }) {
  const { page, pageCount, content, error } = preview;
  const pageLabels = Array.from({ length: pageCount }, (_, index) => use(getString("pagea", "core", index + 1)));
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    preview.outdated && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "preview_outdated", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
      lineNumber: 59,
      columnNumber: 54
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
      lineNumber: 59,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(ContentPreview, { content, error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
      lineNumber: 61,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      Pagination,
      {
        className: "mt-2",
        totalPages: pageCount,
        currentPage: page,
        disabled: content === null,
        ariaLabel: use(getString("pagedcontentnavigation", "core")),
        previousPageLabel: use(getString("previouspage", "core")),
        nextPageLabel: use(getString("nextpage", "core")),
        pageLabelFormatter: (labelledPage) => pageLabels[labelledPage - 1],
        onPageChange: onPage
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
        lineNumber: 62,
        columnNumber: 13
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
    lineNumber: 57,
    columnNumber: 9
  }, this);
}
__name(IndexedContentPreview, "IndexedContentPreview");
function usePreviewDialog(contextId) {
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
      const { items, pagination } = await getIndexedChunks(contextId, sourceId, page);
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
          fileName: "public/local/ai_content/js/esm/src/sourceManager/usePreviewDialog.tsx",
          lineNumber: 146,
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
//# sourceMappingURL=usePreviewDialog.dev.js.map
