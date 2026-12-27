import { useMemo } from "react";
import { Autocomplete, AutocompleteItem } from "@heroui/autocomplete";
import { useTrainStore } from "@/store/trainStore";
import { useRouteSearchStore } from "@/store/routeSearchStore";
import { normalizeCity } from "@/utils/seatCacheDb";
import {
  AUTOCOMPLETE_FLOW_CLASSNAMES,
  AUTOCOMPLETE_INPUT_PROPS,
  AUTOCOMPLETE_LISTBOX_PROPS,
  AUTOCOMPLETE_MAX_LISTBOX_HEIGHT,
  AUTOCOMPLETE_POPOVER_PROPS,
  AUTOCOMPLETE_SCROLL_SHADOW_FLOW_PROPS,
  AUTOCOMPLETE_STATION_FILTER,
  OPTION_ITEM_CLASSNAMES,
  OPTION_ITEM_CLASS_FLOW,
} from "@/utils/dropdownConfig";
import { renderListEnd, renderListStart } from "@/utils/dropdownBoundaries";

export default function SegmentedDestinationStationDropdown() {
  const routeList = useTrainStore((state) => state.routeList);
  const routeInfoList = useTrainStore(
    (state) => state.userTrainRouteInformationList
  );
  const startStation = useRouteSearchStore((state) => state.startStation);
  const endStation = useRouteSearchStore((state) => state.endStation);
  const setEndStation = useRouteSearchStore((state) => state.setEndStation);
  const isSearching = useRouteSearchStore((state) => state.isSearching);

  const startIndex = useMemo(() => {
    if (!startStation) return -1;
    const norm = normalizeCity(startStation);
    return routeList.findIndex((city) => normalizeCity(city) === norm);
  }, [routeList, startStation]);

  const items = useMemo(() => {
    if (startIndex < 0) return [];
    const slice = routeList.slice(startIndex + 1);
    return slice.map((city, offset) => {
      const idx = startIndex + 1 + offset;
      return {
        key: String(idx),
        label: city,
        arrivalTime: routeInfoList[idx]?.arrival_time || undefined,
        badge:
          offset === slice.length - 1
            ? "End"
            : offset === 0
            ? "Next stop"
            : undefined,
      };
    });
  }, [routeList, routeInfoList, startIndex]);

  const selectedKey = useMemo(() => {
    if (!endStation) return null;
    const norm = normalizeCity(endStation);
    const match = items.find((item) => normalizeCity(item.label) === norm);
    return match ? match.key : null;
  }, [items, endStation]);

  return (
    <Autocomplete
      label="Destination Station"
      aria-label="Destination Station"
      placeholder={
        startIndex < 0
          ? "Select starting station first"
          : "Choose destination stop"
      }
      variant="bordered"
      size="sm"
      isVirtualized={false}
      defaultFilter={AUTOCOMPLETE_STATION_FILTER}
      isDisabled={isSearching || startIndex < 0 || items.length === 0}
      maxListboxHeight={AUTOCOMPLETE_MAX_LISTBOX_HEIGHT}
      inputProps={AUTOCOMPLETE_INPUT_PROPS}
      popoverProps={AUTOCOMPLETE_POPOVER_PROPS}
      listboxProps={{
        ...AUTOCOMPLETE_LISTBOX_PROPS,
        topContent: renderListStart(items.length),
        bottomContent: renderListEnd(),
      }}
      scrollShadowProps={AUTOCOMPLETE_SCROLL_SHADOW_FLOW_PROPS}
      classNames={AUTOCOMPLETE_FLOW_CLASSNAMES}
      selectedKey={selectedKey}
      onSelectionChange={(key) => {
        if (key === null) {
          setEndStation(null);
          return;
        }
        const selected = items.find((item) => item.key === String(key));
        setEndStation(selected ? selected.label : null);
      }}
    >
      {items.map((item) => (
        <AutocompleteItem
          key={item.key}
          textValue={item.label}
          className={OPTION_ITEM_CLASS_FLOW}
          classNames={OPTION_ITEM_CLASSNAMES}
          description={
            item.arrivalTime ? `Arrives ${item.arrivalTime}` : undefined
          }
          endContent={
            item.badge ? (
              <span className="shrink-0 ml-2 text-[10px] px-1.5 py-0.5 rounded bg-nord-green/15 border border-nord-green/35 text-nord-green font-semibold whitespace-nowrap">
                {item.badge}
              </span>
            ) : undefined
          }
        >
          {item.label}
        </AutocompleteItem>
      ))}
    </Autocomplete>
  );
}
