var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Sharing switch and indexing status of a source in the source management.
 *
 * @module     local_ai_content/source_manager/sharing_status
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { use } from "react";
import {
  Badge,
  Button,
  ProgressBar,
  Switch
} from "@moodlehq/design-system";
import { COMPONENT, pluginString } from "../strings";
import { canOfferIndexing, formatTimestamp, isActive } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
const STATUS_BADGE_VARIANTS = {
  idle: "secondary",
  queued: "info",
  running: "info",
  indexed: "success",
  failed: "danger",
  outdated: "warning"
};
function SharingStatus({ state, indexingAvailable, disabled, onIndex }) {
  const active = isActive(state);
  const indexLabel = use(state.hasIndex && state.currentModel !== null ? pluginString("indexwithmymodel", state.currentModel) : pluginString("makesearchable"));
  const otherModels = state.canIndexCurrentModel ? state.models.filter((model) => model.status === "indexed").map((model) => model.model) : [];
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    state.hasIndex && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(Badge, { variant: STATUS_BADGE_VARIANTS[state.status], label: state.statusLabel }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 71,
        columnNumber: 21
      }, this),
      active && /* @__PURE__ */ jsxDEV("div", { className: "mt-1", children: /* @__PURE__ */ jsxDEV(
        ProgressBar,
        {
          value: Math.max(2, state.percent),
          min: 0,
          max: 100,
          status: "loading",
          labelVariant: "none",
          title: state.message === "" ? state.statusLabel : state.message,
          count: `${Math.round(state.percent)}%`,
          animated: true
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
          lineNumber: 74,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 73,
        columnNumber: 25
      }, this),
      state.status === "failed" && state.message !== "" && /* @__PURE__ */ jsxDEV("div", { className: "small text-danger mt-1", children: state.message }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 87,
        columnNumber: 25
      }, this),
      otherModels.length > 0 && /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mt-1", children: /* @__PURE__ */ jsxDEV(
        MoodleString,
        {
          identifier: "searchableforothermodels",
          component: COMPONENT,
          params: otherModels.join(", ")
        },
        void 0,
        false,
        {
          fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
          lineNumber: 91,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 90,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 70,
      columnNumber: 17
    }, this),
    !state.hasIndex && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(Badge, { variant: "secondary", label: use(pluginString("sharednotsearchable")) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 102,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mt-1", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "sharednotsearchable_desc", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 104,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 103,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 101,
      columnNumber: 17
    }, this),
    canOfferIndexing(state, indexingAvailable) && /* @__PURE__ */ jsxDEV(
      Button,
      {
        variant: "ghost",
        size: "sm",
        className: "mt-1",
        label: indexLabel,
        disabled: disabled || active,
        onClick: onIndex
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 109,
        columnNumber: 17
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
    lineNumber: 68,
    columnNumber: 9
  }, this);
}
__name(SharingStatus, "SharingStatus");
function SharingCells({ id, name, enabled, state, indexingAvailable, disabled, onToggle, onIndex }) {
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(
      Switch,
      {
        id,
        checked: enabled,
        disabled,
        onChange: onToggle,
        hideLabel: true,
        label: use(pluginString("manager_sharesource", name))
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
        lineNumber: 138,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 137,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: enabled && /* @__PURE__ */ jsxDEV(SharingStatus, { state, indexingAvailable, disabled, onIndex }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 149,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 147,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { className: "text-nowrap", children: enabled && state.hasIndex && formatTimestamp(state.lastIndexedAt) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
      lineNumber: 152,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_manager/sharing_status.tsx",
    lineNumber: 136,
    columnNumber: 9
  }, this);
}
__name(SharingCells, "SharingCells");
export {
  SharingCells,
  SharingStatus
};
//# sourceMappingURL=sharing_status.dev.js.map
