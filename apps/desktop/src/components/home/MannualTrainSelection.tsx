import { useMemo } from "react";
import { useJourneyStore } from "@/store/journeyStore";
import { useTrainStore } from "@/store/trainStore";
import { Autocomplete, AutocompleteItem } from "@heroui/autocomplete";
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

type TrainListItem = {
  key: string;
  label: string;
  boundary: "top" | "bottom" | null;
  badge?: string;
};

export default function MannualTrainSelection() {
  const items = useJourneyStore((state) => state.formattedTrainList);
  const clearCorridorStations = useJourneyStore(
    (state) => state.clearCorridorStations
  );
  const setUserTrainName = useTrainStore((state) => state.setUserTrainName);
  const userTrainName = useTrainStore((state) => state.userTrainName);
  const extractTrainModel = useTrainStore((state) => state.extractTrainModel);
  const setUserTrainModel = useTrainStore((state) => state.setUserTrainModel);
  const clearDiscoveredTrains = useTrainStore(
    (state) => state.clearDiscoveredTrains
  );

  const selectedKey = items.find((item) => item.label === userTrainName)?.key;

  const listItems = useMemo<TrainListItem[]>(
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
      label="Select Train"
      aria-label="Select Train Manually"
      placeholder="Search train name or number"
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
        if (key === null) {
          if (selectedKey !== undefined) {
            setUserTrainName(null);
            setUserTrainModel(null);
          }
          return;
        }
        if (isBoundaryKey(key)) return;
        const selected = items.find((item) => String(item.key) === String(key));
        if (!selected) return;
        const trainName = String(selected.label);
        if (trainName === userTrainName) return;
        // Switching to a manual train clears corridor origin/destination and
        // the old corridor's Available Trains list so unrelated stations aren't left behind.
        clearCorridorStations();
        clearDiscoveredTrains();
        setUserTrainName(trainName);
        extractTrainModel(trainName);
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
