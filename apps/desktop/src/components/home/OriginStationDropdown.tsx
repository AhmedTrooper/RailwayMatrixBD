import { useMemo } from "react";
import { useJourneyStore } from "@/store/journeyStore";
import { Autocomplete, AutocompleteItem } from "@heroui/react";
import {
  AUTOCOMPLETE_DEFAULT_FILTER,
  AUTOCOMPLETE_INPUT_PROPS,
  AUTOCOMPLETE_ITEM_HEIGHT,
  AUTOCOMPLETE_LISTBOX_VIRTUALIZED_PROPS,
  AUTOCOMPLETE_MAX_LISTBOX_HEIGHT,
  AUTOCOMPLETE_POPOVER_PROPS,
  AUTOCOMPLETE_SCROLL_SHADOW_VIRTUALIZED_PROPS,
  AUTOCOMPLETE_VIRTUALIZED_CLASSNAMES,
  BOUNDARY_ITEM_CLASSNAMES,
  BOUNDARY_ITEM_CLASS_VIRTUALIZED_BOTTOM,
  BOUNDARY_ITEM_CLASS_VIRTUALIZED_TOP,
  LIST_BOUNDARY_KEYS,
  LIST_END_KEY,
  LIST_START_KEY,
  OPTION_ITEM_CLASSNAMES,
  OPTION_ITEM_CLASS_VIRTUALIZED,
  isBoundaryKey,
} from "@/utils/dropdownConfig";

type StationListItem = {
  key: string;
  label: string;
  boundary: "top" | "bottom" | null;
  badge?: string;
};

export default function OriginStationDropDown() {
  const items = useJourneyStore((state) => state.originStationList);
  const setOriginStation = useJourneyStore((state) => state.setOriginStation);
  const originStation = useJourneyStore((state) => state.originStation);

  const selectedKey = items.find((item) => item.label === originStation)?.key;

  const listItems = useMemo<StationListItem[]>(
    () => [
      {
        key: LIST_START_KEY,
        label: `▲ Start (${items.length})`,
        boundary: "top",
      },
      ...items.map((item, idx) => ({
        key: String(item.key),
        label: String(item.label),
        boundary: null,
        badge:
          idx === 0
            ? "First"
            : idx === items.length - 1
            ? "Last"
            : undefined,
      })),
      {
        key: LIST_END_KEY,
        label: "▼ End",
        boundary: "bottom",
      },
    ],
    [items]
  );

  return (
    <Autocomplete
      label="Origin Station"
      aria-label="Origin Station"
      placeholder="Choose origin"
      variant="bordered"
      size="sm"
      isVirtualized
      defaultItems={listItems}
      defaultFilter={AUTOCOMPLETE_DEFAULT_FILTER}
      disabledKeys={LIST_BOUNDARY_KEYS}
      maxListboxHeight={AUTOCOMPLETE_MAX_LISTBOX_HEIGHT}
      itemHeight={AUTOCOMPLETE_ITEM_HEIGHT}
      inputProps={AUTOCOMPLETE_INPUT_PROPS}
      popoverProps={AUTOCOMPLETE_POPOVER_PROPS}
      listboxProps={AUTOCOMPLETE_LISTBOX_VIRTUALIZED_PROPS}
      scrollShadowProps={AUTOCOMPLETE_SCROLL_SHADOW_VIRTUALIZED_PROPS}
      classNames={AUTOCOMPLETE_VIRTUALIZED_CLASSNAMES}
      selectedKey={selectedKey === undefined ? null : String(selectedKey)}
      onSelectionChange={(key) => {
        if (key === null || isBoundaryKey(key)) {
          if (key === null) setOriginStation(null);
          return;
        }
        const selected = items.find((item) => String(item.key) === String(key));
        setOriginStation(selected ? String(selected.label) : null);
      }}
    >
      {(item) =>
        item.boundary ? (
          <AutocompleteItem
            key={item.key}
            textValue={item.label}
            className={
              item.boundary === "top"
                ? BOUNDARY_ITEM_CLASS_VIRTUALIZED_TOP
                : BOUNDARY_ITEM_CLASS_VIRTUALIZED_BOTTOM
            }
            classNames={BOUNDARY_ITEM_CLASSNAMES}
          >
            {item.label}
          </AutocompleteItem>
        ) : (
          <AutocompleteItem
            key={item.key}
            textValue={item.label}
            className={OPTION_ITEM_CLASS_VIRTUALIZED}
            classNames={OPTION_ITEM_CLASSNAMES}
            endContent={
              item.badge ? (
                <span className="shrink-0 ml-2 text-[10px] px-1.5 py-0.5 rounded bg-rail-hover border border-rail-border-strong text-rail-muted font-semibold">
                  {item.badge}
                </span>
              ) : undefined
            }
          >
            {item.label}
          </AutocompleteItem>
        )
      }
    </Autocomplete>
  );
}
