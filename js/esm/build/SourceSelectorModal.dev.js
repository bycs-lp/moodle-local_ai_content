var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * The source selector in a modal, opened by any button of a page. The selection is saved via the REST API.
 *
 * AMD modules open it with openSourceSelectorModal() of local_ai_content/source_selector.
 *
 * @module     local_ai_content/SourceSelectorModal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef } from "react";
import { closeModal, openReactModal } from "./modal";
import { StringButton } from "./sourceSelector/Common";
import { confirmUnsavedChanges } from "./sourceSelector/confirmUnsavedChanges";
import { SaveActions } from "./sourceSelector/SaveActions";
import { SelectorPanel } from "./sourceSelector/SelectorPanel";
import { useSavedSelection } from "./sourceSelector/useSavedSelection";
import { pluginString, StringsProvider } from "./strings";
function ModalSelector({ contextId, defaultMode, modal, onCloseRequestChange }) {
  const { editor, saving, save } = useSavedSelection(contextId, defaultMode);
  const confirmingReference = useRef(false);
  const close = /* @__PURE__ */ __name(async () => {
    if (editor.changed) {
      if (confirmingReference.current) {
        return;
      }
      confirmingReference.current = true;
      let decision;
      try {
        decision = await confirmUnsavedChanges({ canSave: true });
      } finally {
        confirmingReference.current = false;
      }
      if (decision === "cancel" || decision === "save" && !await save()) {
        return;
      }
    }
    await closeModal(modal);
  }, "close");
  useEffect(() => {
    onCloseRequestChange(() => {
      if (!editor.changed) {
        return true;
      }
      void close();
      return false;
    });
  });
  return /* @__PURE__ */ jsxDEV(
    SelectorPanel,
    {
      editor,
      locked: saving,
      onClose: () => {
        void close();
      },
      actions: /* @__PURE__ */ jsxDEV(
        SaveActions,
        {
          saving,
          changed: editor.changed,
          cancelButton: /* @__PURE__ */ jsxDEV(
            StringButton,
            {
              variant: "secondary",
              identifier: "cancel",
              component: "core",
              disabled: saving,
              onClick: () => {
                void close();
              }
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/SourceSelectorModal.tsx",
              lineNumber: 113,
              columnNumber: 25
            },
            this
          ),
          onSave: () => {
            void save().then(async (saved) => {
              if (saved) {
                await closeModal(modal);
              }
              return saved;
            });
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/SourceSelectorModal.tsx",
          lineNumber: 109,
          columnNumber: 17
        },
        this
      )
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/SourceSelectorModal.tsx",
      lineNumber: 102,
      columnNumber: 9
    },
    this
  );
}
__name(ModalSelector, "ModalSelector");
function ModalContent(props) {
  return /* @__PURE__ */ jsxDEV(StringsProvider, { children: /* @__PURE__ */ jsxDEV(ModalSelector, { ...props }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorModal.tsx",
    lineNumber: 147,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/local/ai_content/js/esm/src/SourceSelectorModal.tsx",
    lineNumber: 146,
    columnNumber: 9
  }, this);
}
__name(ModalContent, "ModalContent");
const openSourceSelectorModal = /* @__PURE__ */ __name(async (contextId, { defaultMode = "search" } = {}) => {
  let decideClose = /* @__PURE__ */ __name(() => true, "decideClose");
  const title = await pluginString("selector_title");
  return new Promise((resolve) => {
    void openReactModal(
      {
        title,
        // The content renders its own title and buttons.
        frameless: true,
        onCloseRequest: /* @__PURE__ */ __name(() => decideClose(), "onCloseRequest"),
        onHidden() {
          resolve();
        }
      },
      ModalContent,
      (modal) => ({
        contextId,
        defaultMode,
        modal,
        onCloseRequestChange(decide) {
          decideClose = decide;
        }
      })
    );
  });
}, "openSourceSelectorModal");
export {
  openSourceSelectorModal
};
//# sourceMappingURL=SourceSelectorModal.dev.js.map
