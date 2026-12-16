var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Sharing switch and indexing status of a source in the source management.
 *
 * @module     local_ai_content/sourceManager/SharingStatus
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
import { canOfferIndexing, isActive } from "./helpers";
import MoodleString from "@moodle/lms/core/String";
const STATUS_BADGE_VARIANTS = {
  idle: "secondary",
  queued: "info",
  running: "info",
  indexed: "success",
  failed: "danger",
  outdated: "warning"
};
const indexLabelIdentifier = /* @__PURE__ */ __name((state) => {
  if (!state.hasIndex || state.currentModel === null) {
    return "makesearchable";
  }
  const ownStatus = state.models.find((model) => model.model === state.currentModel)?.status;
  if (ownStatus === "failed") {
    return "indexretry";
  }
  if (ownStatus === "outdated") {
    return "indexupdate";
  }
  return "indexwithmymodel";
}, "indexLabelIdentifier");
function SharingStatus({ state, indexingAvailable, disabled, onIndex }) {
  const active = isActive(state);
  const indexLabel = use(pluginString(indexLabelIdentifier(state)));
  const otherModels = state.canIndexCurrentModel ? state.models.filter((model) => model.status === "indexed").map((model) => model.model) : [];
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    state.hasIndex && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(Badge, { variant: STATUS_BADGE_VARIANTS[state.status], label: state.statusLabel }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 92,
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
          fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
          lineNumber: 95,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 94,
        columnNumber: 25
      }, this),
      state.status === "failed" && state.message !== "" && /* @__PURE__ */ jsxDEV("div", { className: "small text-danger mt-1", children: state.message }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 108,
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
          fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
          lineNumber: 112,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 111,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
      lineNumber: 91,
      columnNumber: 17
    }, this),
    !state.hasIndex && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(Badge, { variant: "secondary", label: use(pluginString("sharednotsearchable")) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 123,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "small text-muted mt-1", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "sharednotsearchable_desc", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 125,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 124,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
      lineNumber: 122,
      columnNumber: 17
    }, this),
    canOfferIndexing(state, indexingAvailable) && /* @__PURE__ */ jsxDEV(
      Button,
      {
        variant: "outline-secondary",
        size: "sm",
        className: "mt-1",
        label: indexLabel,
        disabled: disabled || active,
        onClick: onIndex
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 130,
        columnNumber: 17
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
    lineNumber: 89,
    columnNumber: 9
  }, this);
}
__name(SharingStatus, "SharingStatus");
function SharingCells({ id, name, enabled, readable = true, state, indexingAvailable, disabled, onToggle, onIndex }) {
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("td", { "data-label": use(pluginString("manager_column_shared")), children: /* @__PURE__ */ jsxDEV(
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
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 163,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
      lineNumber: 162,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { children: [
      enabled && !readable && /* @__PURE__ */ jsxDEV("div", { className: "small text-danger", children: /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "manager_modulenotreadable", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 175,
        columnNumber: 25
      }, this) }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 174,
        columnNumber: 21
      }, this),
      enabled && readable && /* @__PURE__ */ jsxDEV(SharingStatus, { state, indexingAvailable, disabled, onIndex }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
        lineNumber: 179,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
      lineNumber: 172,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("td", { "data-label": use(pluginString("manager_column_lastindexed")), children: enabled && state.hasIndex && (state.lastIndexedLabel ?? "-") }, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
      lineNumber: 183,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/sourceManager/SharingStatus.tsx",
    lineNumber: 161,
    columnNumber: 9
  }, this);
}
__name(SharingCells, "SharingCells");
export {
  SharingCells,
  SharingStatus
};
//# sourceMappingURL=SharingStatus.dev.js.map
