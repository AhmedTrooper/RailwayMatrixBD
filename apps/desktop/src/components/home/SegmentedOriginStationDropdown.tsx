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

export default function SegmentedOriginStationDropdown() {
  const routeList = useTrainStore((state) => state.routeList);
  const routeInfoList = useTrainStore(
    (state) => state.userTrainRouteInformationList
  );
  const startStation = useRouteSearchStore((state) => state.startStation);
  const setStartStation = useRouteSearchStore((state) => state.setStartStation);
  const isSearching = useRouteSearchStore((state) => state.isSearching);

  const items = useMemo(() => {
    const slice = routeList.slice(0, Math.max(0, routeList.length - 1));
    return slice.map((city, idx) => ({
      key: String(idx),
      label: city,
      departureTime: routeInfoList[idx]?.departure_time || undefined,
      badge:
        idx === 0
          ? "Start"
          : idx === slice.length - 1
          ? "Last boarding"
          : undefined,
    }));
  }, [routeList, routeInfoList]);

  const selectedKey = useMemo(() => {
    if (!startStation) return null;
    const norm = normalizeCity(startStation);
    const match = items.find((item) => normalizeCity(item.label) === norm);
    return match ? match.key : null;
  }, [items, startStation]);

  return (
    <Autocomplete
      label="Starting Station"
      aria-label="Starting Station"
      placeholder="Choose boarding stop"
      variant="bordered"
      size="sm"
      isVirtualized={false}
      defaultFilter={AUTOCOMPLETE_STATION_FILTER}
      isDisabled={isSearching || items.length === 0}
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
          setStartStation(null);
          return;
        }
        const selected = items.find((item) => item.key === String(key));
        setStartStation(selected ? selected.label : null);
      }}
    >
      {items.map((item) => (
        <AutocompleteItem
          key={item.key}
          textValue={item.label}
          className={OPTION_ITEM_CLASS_FLOW}
          classNames={OPTION_ITEM_CLASSNAMES}
          description={
            item.departureTime ? `Departs ${item.departureTime}` : undefined
          }
          endContent={
            item.badge ? (
              <span className="shrink-0 ml-2 text-[10px] px-1.5 py-0.5 rounded bg-nord-ocean/25 border border-nord-ice/40 text-nord-frost font-semibold whitespace-nowrap">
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
