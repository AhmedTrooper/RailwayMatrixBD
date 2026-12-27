export const LIST_START_KEY = "__list_start__";
export const LIST_END_KEY = "__list_end__";
export const LIST_BOUNDARY_KEYS = [LIST_START_KEY, LIST_END_KEY];

export const isBoundaryKey = (key: string | number | null | undefined): boolean =>
  key === LIST_START_KEY || key === LIST_END_KEY;

export const AUTOCOMPLETE_MAX_LISTBOX_HEIGHT = 200;
export const AUTOCOMPLETE_ITEM_HEIGHT = 40;

const normalizeFilterText = (value: string): string =>
  value.trim().toLowerCase().replace(/[\s_]+/g, " ");

export const AUTOCOMPLETE_STATION_FILTER = (
  textValue: string,
  inputValue: string
): boolean => {
  const needle = normalizeFilterText(inputValue);
  if (!needle) return true;
  return normalizeFilterText(textValue).includes(needle);
};

export const AUTOCOMPLETE_DEFAULT_FILTER = (
  textValue: string,
  inputValue: string
): boolean => {
  if (!inputValue) return true;
  if (textValue.startsWith("▲ Start") || textValue === "▼ End") return true;
  return AUTOCOMPLETE_STATION_FILTER(textValue, inputValue);
};

export const POPOVER_FAST_MOTION_PROPS = {
  variants: {
    enter: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.09, ease: "easeOut" },
    },
    exit: {
      opacity: 0,
      scale: 0.99,
      transition: { duration: 0.06, ease: "easeIn" },
    },
  },
};

export const AUTOCOMPLETE_POPOVER_PROPS = {
  motionProps: POPOVER_FAST_MOTION_PROPS,
  classNames: {
    content:
      "max-w-[calc(100vw-16px)] bg-rail-popover border border-rail-border-strong text-rail-ink shadow-xl overflow-hidden p-1 rounded-lg",
  },
};

export const AUTOCOMPLETE_LISTBOX_PROPS = {
  disableAnimation: true,
  className: "p-1",
  classNames: {
    list: "gap-1 py-0.5",
  },
  itemClasses: {
    base: "rounded-md text-rail-ink data-[hover=true]:bg-rail-hover data-[hover=true]:text-rail-ink data-[selectable=true]:focus:bg-rail-hover data-[selected=true]:bg-rail-active data-[selected=true]:text-nord-frost",
  },
};

export const AUTOCOMPLETE_LISTBOX_VIRTUALIZED_PROPS = {
  disableAnimation: true,
  className: "p-0.5",
  itemClasses: {
    base: "rounded-md text-rail-ink data-[hover=true]:bg-rail-hover data-[hover=true]:text-rail-ink data-[selectable=true]:focus:bg-rail-hover data-[selected=true]:bg-rail-active data-[selected=true]:text-nord-frost",
  },
};

export const AUTOCOMPLETE_INPUT_PROPS = {
  classNames: {
    label: "pr-7 truncate max-w-full !text-rail-muted text-[11px]",
    inputWrapper:
      "bg-rail-raised border-rail-input hover:border-rail-border-strong group-data-[focus=true]:border-nord-frost rounded-md",
    input: "text-rail-ink placeholder:text-rail-subtle text-xs",
  },
};

export const AUTOCOMPLETE_SCROLL_SHADOW_VIRTUALIZED_PROPS = {
  isEnabled: false,
  hideScrollBar: false,
};

export const AUTOCOMPLETE_VIRTUALIZED_CLASSNAMES = {
  listboxWrapper: "!max-h-none !overflow-visible",
  selectorButton: "text-rail-muted hover:text-rail-ink",
  clearButton: "text-rail-muted hover:text-rail-ink",
};

export const AUTOCOMPLETE_FLOW_CLASSNAMES = {
  selectorButton: "text-rail-muted hover:text-rail-ink",
  clearButton: "text-rail-muted hover:text-rail-ink",
};

export const AUTOCOMPLETE_SCROLL_SHADOW_FLOW_PROPS = {
  isEnabled: false,
  hideScrollBar: false,
};

export const BOUNDARY_ITEM_CLASS_VIRTUALIZED_TOP =
  "pointer-events-none select-none whitespace-nowrap truncate text-[11px] font-semibold uppercase tracking-wider text-rail-subtle !h-[28px] mt-[2px] mb-[10px] px-2 border-b border-rail-border opacity-95";

export const BOUNDARY_ITEM_CLASS_VIRTUALIZED_BOTTOM =
  "pointer-events-none select-none whitespace-nowrap truncate text-[11px] font-semibold uppercase tracking-wider text-rail-subtle !h-[28px] mt-[10px] mb-[2px] px-2 border-t border-rail-border opacity-95";

export const BOUNDARY_ITEM_CLASSNAMES = {
  title: "truncate whitespace-nowrap leading-none",
};

export const OPTION_ITEM_CLASS_VIRTUALIZED = "!h-[32px] my-[4px]";

export const OPTION_ITEM_CLASS_FLOW = "py-1.5";

export const OPTION_ITEM_CLASSNAMES = {
  title: "truncate whitespace-nowrap min-w-0",
  description: "truncate whitespace-nowrap text-[11px] text-rail-subtle",
};
