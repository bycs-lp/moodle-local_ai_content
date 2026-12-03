var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Source rows of the source selector: checkbox, label, size, mode switch and actions of one source.
 *
 * @module     local_ai_content/source_selector/source_row
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { Fragment as Fragment2, use } from "react";
import { Badge, Button, Checkbox } from "@moodlehq/design-system";
import { SourceLabel } from "../source_ui";
import { COMPONENT, pluginString } from "../strings";
import {
  getSizeString,
  MODE_ICONS,
  MODES
} from "./helpers";
import MoodleString from "@moodle/lms/core/String";
function OutdatedBadge() {
  return /* @__PURE__ */ jsxDEV(
    Badge,
    {
      variant: "warning",
      label: use(pluginString("sourceoutdated")),
      title: use(pluginString("sourceoutdated_desc")),
      startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-exclamation-triangle", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 49,
        columnNumber: 24
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
      lineNumber: 45,
      columnNumber: 9
    },
    this
  );
}
__name(OutdatedBadge, "OutdatedBadge");
function ModeSwitch({ source, mode, idPrefix, disabled, onChange }) {
  const unavailable = MODES.find((option) => !source.modes.includes(option));
  if (disabled || unavailable !== void 0) {
    const help = unavailable === void 0 ? `selector_mode_${mode}_help` : `selector_mode_${unavailable}_unavailable`;
    return /* @__PURE__ */ jsxDEV(
      Badge,
      {
        variant: "secondary",
        subtle: true,
        className: "flex-shrink-0",
        label: use(pluginString(`selector_mode_${mode}`)),
        title: use(pluginString(help)),
        startIcon: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${MODE_ICONS[mode]}`, "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
          lineNumber: 80,
          columnNumber: 28
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 74,
        columnNumber: 13
      },
      this
    );
  }
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: "btn-group btn-group-sm flex-shrink-0",
      role: "radiogroup",
      "aria-label": use(pluginString("selector_mode", source.name)),
      children: MODES.map((option) => {
        const id = `${idPrefix}-mode-${option}`;
        return /* @__PURE__ */ jsxDEV(Fragment2, { children: [
          /* @__PURE__ */ jsxDEV(
            "input",
            {
              type: "radio",
              className: "btn-check",
              id,
              name: `${idPrefix}-mode`,
              checked: mode === option,
              onChange: () => {
                onChange(option);
              }
            },
            void 0,
            false,
            {
              fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
              lineNumber: 95,
              columnNumber: 25
            },
            this
          ),
          /* @__PURE__ */ jsxDEV(
            "label",
            {
              className: "btn btn-outline-primary text-nowrap",
              htmlFor: id,
              title: use(pluginString(`selector_mode_${option}_help`)),
              children: [
                /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${MODE_ICONS[option]} me-1`, "aria-hidden": "true" }, void 0, false, {
                  fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
                  lineNumber: 110,
                  columnNumber: 29
                }, this),
                /* @__PURE__ */ jsxDEV(MoodleString, { identifier: `selector_mode_${option}`, component: COMPONENT }, void 0, false, {
                  fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
                  lineNumber: 111,
                  columnNumber: 29
                }, this)
              ]
            },
            void 0,
            true,
            {
              fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
              lineNumber: 105,
              columnNumber: 25
            },
            this
          )
        ] }, option, true, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
          lineNumber: 94,
          columnNumber: 21
        }, this);
      })
    },
    void 0,
    false,
    {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
      lineNumber: 86,
      columnNumber: 9
    },
    this
  );
}
__name(ModeSwitch, "ModeSwitch");
function SourceRow({ source, context }) {
  const { idPrefix, selection, readOnly, warnChars, onToggle, onModeChange, onRemove } = context;
  const id = `${idPrefix}-${source.id}`;
  const mode = selection.get(source.id);
  const [sizeIdentifier, sizeParameter] = getSizeString(source.contentLength);
  const sizeTitle = source.contentLength === null ? use(pluginString("selector_size_unknown_help")) : void 0;
  const tooLong = mode === "full" && warnChars > 0 && source.contentLength !== null && source.contentLength > warnChars;
  return /* @__PURE__ */ jsxDEV("li", { className: "d-flex flex-wrap align-items-center gap-2 py-2", children: [
    /* @__PURE__ */ jsxDEV(
      Checkbox,
      {
        id,
        checked: mode !== void 0,
        onChange: () => {
          onToggle(source);
        },
        disabled: readOnly,
        hideLabel: true,
        label: source.name
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 136,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      SourceLabel,
      {
        htmlFor: id,
        iconUrl: source.iconUrl,
        name: source.name,
        details: /* @__PURE__ */ jsxDEV(Fragment, { children: [
          source.typeName,
          source.sourceType !== "external" && /* @__PURE__ */ jsxDEV("span", { title: sizeTitle, children: [
            " \xB7 ",
            /* @__PURE__ */ jsxDEV(MoodleString, { identifier: sizeIdentifier, component: COMPONENT, params: sizeParameter }, void 0, false, {
              fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
              lineNumber: 156,
              columnNumber: 33
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
            lineNumber: 154,
            columnNumber: 29
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
          lineNumber: 151,
          columnNumber: 21
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 146,
        columnNumber: 13
      },
      this
    ),
    source.outdated && /* @__PURE__ */ jsxDEV(OutdatedBadge, {}, void 0, false, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
      lineNumber: 162,
      columnNumber: 33
    }, this),
    mode !== void 0 && onModeChange && /* @__PURE__ */ jsxDEV(
      ModeSwitch,
      {
        source,
        mode,
        idPrefix: id,
        disabled: readOnly,
        onChange: (newMode) => {
          onModeChange(source, newMode);
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 164,
        columnNumber: 17
      },
      this
    ),
    onRemove && !readOnly && /* @__PURE__ */ jsxDEV(
      Button,
      {
        variant: "ghost",
        size: "sm",
        title: use(pluginString("selector_removesource", source.name)),
        "aria-label": use(pluginString("selector_removesource", source.name)),
        startIcon: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-unlink m-0", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
          lineNumber: 180,
          columnNumber: 32
        }, this),
        onClick: () => {
          onRemove(source);
        }
      },
      void 0,
      false,
      {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 175,
        columnNumber: 17
      },
      this
    ),
    tooLong && /* @__PURE__ */ jsxDEV("div", { className: "w-100 small text-warning-emphasis ps-4", role: "status", children: [
      /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-exclamation-triangle me-1", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 188,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(MoodleString, { identifier: "selector_fullwarning", component: COMPONENT }, void 0, false, {
        fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
        lineNumber: 189,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
      lineNumber: 187,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/ai_content/js/esm/src/source_selector/source_row.tsx",
    lineNumber: 135,
    columnNumber: 9
  }, this);
}
__name(SourceRow, "SourceRow");
export {
  SourceRow
};
//# sourceMappingURL=source_row.dev.js.map
