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
  useEffect,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import {
  createDocument,
  deleteDocument,
  getSourceOverview,
  updateDocument
} from "../api/sources";
import { escapeHtml } from "../modal";
import { pluginString } from "../strings";
import { useModal } from "../useModal";
import { requireAsync } from "@moodle/lms/core/amd";
import Pending from "@moodle/lms/core/pending";
import MoodleString from "@moodle/lms/core/String";
import { getString } from "@moodle/lms/core/stringUtils";
function DocumentForm({ draft, showValidation, error, nameReference, onChange }) {
  const nameInvalid = showValidation && draft.name.trim() === "";
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-name", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "name" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 76,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 75,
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
          lineNumber: 78,
          columnNumber: 17
        },
        this
      ),
      nameInvalid && /* @__PURE__ */ jsxDEV("div", { id: "local_ai_content-document-name-feedback", className: "invalid-feedback", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "required" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 92,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 91,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 74,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-description", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "description" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 98,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 97,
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
          lineNumber: 100,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 96,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mb-3", children: [
      /* @__PURE__ */ jsxDEV("label", { className: "form-label", htmlFor: "local_ai_content-document-content", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "content" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 111,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
        lineNumber: 110,
        columnNumber: 17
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
          lineNumber: 113,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 109,
      columnNumber: 13
    }, this),
    error !== null && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-danger mb-0", role: "alert", children: error }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
      lineNumber: 123,
      columnNumber: 32
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
    lineNumber: 73,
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
    const { id, scope, ...fields } = draft;
    const saved = await overview.runAction(async () => {
      if (id === null) {
        await createDocument(contextId, scope, fields);
      } else {
        await updateDocument(contextId, id, fields);
      }
      overview.applyPayload(await getSourceOverview(contextId));
    });
    if (saved) {
      await modal.close();
    }
  }, "save");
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
        content: ""
      });
    },
    openEdit({ id, name, description, content }, scope) {
      void open({
        id,
        scope,
        name,
        description,
        content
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
          onChange: setDraft
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/sourceManager/useDocumentDialog.tsx",
          lineNumber: 238,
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
