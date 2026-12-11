var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Modal creating or editing a document source, and the confirmation deleting one.
 *
 * @module     local_ai_content/sourceManager/useDocumentDialog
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
import { Button, Link } from "@moodlehq/design-system";
import {
  createDocument,
  deleteDocument,
  getSourceOverview,
  updateDocument
} from "../api/sources";
import { escapeHtml } from "../modal";
import { COMPONENT, pluginString } from "../strings";
import { useModal } from "../useModal";
import { chooseDocumentFile } from "./chooseDocumentFile";
import { requireAsync } from "@moodle/lms/core/amd";
import Pending from "@moodle/lms/core/pending";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
const toInput = /* @__PURE__ */ __name(({ name, description, content, file, upload }) => {
  if (upload !== null) {
    return { name, description, draftItemId: upload.draftItemId };
  }
  return file === null ? { name, description, content } : { name, description };
}, "toInput");
function DocumentFile({ draft, onChoose, onRemove }) {
  const hasFile = draft.file !== null || draft.upload !== null;
  return /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "form-label", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "documentfile", component: COMPONENT }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 100,
      columnNumber: 41
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 100,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex flex-wrap align-items-center gap-2", children: [
      draft.upload !== null && /* @__PURE__ */ jsxDEV("span", { children: draft.upload.fileName }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 102,
        columnNumber: 43
      }, this),
      draft.upload === null && draft.file !== null && /* @__PURE__ */ jsxDEV(
        Link,
        {
          href: draft.file.url,
          label: draft.file.name,
          "aria-label": use(pluginString("manager_documentfile_download", draft.file.name)),
          startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-download", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
            lineNumber: 108,
            columnNumber: 36
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 104,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        Button,
        {
          variant: "outline-secondary",
          size: "md",
          label: use(pluginString(hasFile ? "manager_documentfile_replace" : "manager_documentfile_choose")),
          startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-upload", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
            lineNumber: 115,
            columnNumber: 32
          }, this),
          onClick: (event) => {
            onChoose(event.currentTarget);
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 111,
          columnNumber: 17
        },
        this
      ),
      draft.upload !== null && /* @__PURE__ */ jsxDEV(
        Button,
        {
          variant: "ghost",
          size: "md",
          label: use(pluginString("manager_documentfile_remove")),
          onClick: onRemove
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 121,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 101,
      columnNumber: 13
    }, this),
    hasFile && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV("div", { className: "form-text", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_documentfile_hint", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 132,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 131,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning mt-2 mb-0", role: "note", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_documentfile_visibility", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 135,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 134,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 130,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
    lineNumber: 99,
    columnNumber: 9
  }, this);
}
__name(DocumentFile, "DocumentFile");
function DocumentForm({ draft, showValidation, error, nameReference, onChange, onChooseFile }) {
  const nameInvalid = showValidation && draft.name.trim() === "";
  const hasFile = draft.file !== null || draft.upload !== null;
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-name", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "name" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 161,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 160,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          ref: nameReference,
          id: "local_ai_content-document-name",
          className: `form-control${nameInvalid ? " is-invalid" : ""}`,
          value: draft.name,
          required: true,
          "aria-invalid": nameInvalid,
          "aria-describedby": nameInvalid ? "local_ai_content-document-name-feedback" : void 0,
          onChange: (event) => {
            onChange({ ...draft, name: event.target.value });
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 163,
          columnNumber: 17
        },
        this
      ),
      nameInvalid && /* @__PURE__ */ jsxDEV("div", { id: "local_ai_content-document-name-feedback", className: "invalid-feedback", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "required" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 177,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 176,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 159,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-description", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "description" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 183,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 182,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          id: "local_ai_content-document-description",
          className: "form-control",
          value: draft.description,
          onChange: (event) => {
            onChange({ ...draft, description: event.target.value });
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 185,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 181,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      DocumentFile,
      {
        draft,
        onChoose: onChooseFile,
        onRemove: () => {
          onChange({ ...draft, upload: null });
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 194,
        columnNumber: 13
      },
      this
    ),
    !hasFile && /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-content", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "content" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 204,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 203,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(
        "textarea",
        {
          id: "local_ai_content-document-content",
          className: "form-control",
          rows: 10,
          value: draft.content,
          onChange: (event) => {
            onChange({ ...draft, content: event.target.value });
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 206,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 202,
      columnNumber: 17
    }, this),
    error !== null && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-danger mb-0", role: "alert", children: error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 217,
      columnNumber: 32
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
    lineNumber: 158,
    columnNumber: 9
  }, this);
}
__name(DocumentForm, "DocumentForm");
function useDocumentDialog(contextId, overview) {
  const [draft, setDraft] = useState(null);
  const [showValidation, setShowValidation] = useState(false);
  const modal = useModal();
  const saveReference = useRef(() => void 0);
  const nameReference = useRef(null);
  const open = /* @__PURE__ */ __name(async (document) => {
    setDraft(document);
    setShowValidation(false);
    overview.setError(null);
    await modal.open({
      title: await pluginString(document.id === null ? "manager_createdocument" : "manager_editdocument"),
      saveLabel: await getString("savechanges", "core"),
      onSave() {
        saveReference.current();
      },
      onHidden() {
        setDraft(null);
      }
    });
  }, "open");
  const save = /* @__PURE__ */ __name(async () => {
    if (draft === null || !modal.isOpen()) {
      return;
    }
    if (draft.name.trim() === "") {
      setShowValidation(true);
      nameReference.current?.focus();
      return;
    }
    const { id, scope } = draft;
    const fields = toInput(draft);
    const saved = await overview.runAction(async () => {
      if (id === null) {
        await createDocument(contextId, scope, fields);
      } else {
        await updateDocument(contextId, id, fields);
      }
      overview.applyPayload(await getSourceOverview(contextId));
    }, { reportInDialog: true });
    if (saved) {
      await modal.close();
    }
  }, "save");
  const chooseFile = /* @__PURE__ */ __name((trigger) => {
    void chooseDocumentFile(contextId, trigger, (upload) => {
      setDraft((current) => current && {
        ...current,
        upload,
        name: current.name.trim() === "" ? upload.fileName.replace(/\.[^.]*$/u, "") : current.name
      });
    });
  }, "chooseFile");
  useEffect(() => {
    saveReference.current = () => {
      void save();
    };
  });
  const confirmDelete = /* @__PURE__ */ __name(async (document) => {
    const pending = new Pending("local_ai_content/useDocumentDialog:confirmdelete");
    let confirmation;
    try {
      const notification = await requireAsync("core/notification");
      confirmation = notification.deleteCancelPromise(
        await pluginString("manager_deletedocument"),
        // The question is rendered as HTML.
        escapeHtml(await pluginString("manager_deletedocument_confirm", document.name)),
        await getString("delete", "core")
      );
    } finally {
      pending.resolve();
    }
    try {
      await confirmation;
    } catch {
      return;
    }
    await overview.runAction(async () => {
      await deleteDocument(contextId, document.id);
      overview.applyPayload(await getSourceOverview(contextId));
    });
  }, "confirmDelete");
  return {
    isOpen: modal.bodyRoot !== null,
    openCreate(scope) {
      void open({
        id: null,
        scope,
        name: "",
        description: "",
        content: "",
        file: null,
        upload: null
      });
    },
    openEdit({ id, name, description, content, fileName, fileUrl }, scope) {
      void open({
        id,
        scope,
        name,
        description,
        content,
        file: fileName !== null && fileUrl !== null ? { name: fileName, url: fileUrl } : null,
        upload: null
      });
    },
    confirmDelete(document) {
      void confirmDelete(document);
    },
    portal: draft !== null && modal.bodyRoot !== null && createPortal(
      /* @__PURE__ */ jsxDEV(
        DocumentForm,
        {
          draft,
          showValidation,
          error: overview.error,
          nameReference,
          onChange: setDraft,
          onChooseFile: chooseFile
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 350,
          columnNumber: 13
        },
        this
      ),
      modal.bodyRoot
    )
  };
}
__name(useDocumentDialog, "useDocumentDialog");
export {
  useDocumentDialog
};
//# sourceMappingURL=useDocumentDialog.dev.js.map
