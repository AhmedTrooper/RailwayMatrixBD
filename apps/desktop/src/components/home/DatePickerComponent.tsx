import { useEffect } from "react";
import { useJourneyStore } from "@/store/journeyStore";
import { DatePicker, DateValue } from "@heroui/react";
import { getLocalTimeZone, today } from "@internationalized/date";
import { POPOVER_FAST_MOTION_PROPS } from "@/utils/dropdownConfig";

const getDhakaToday = () => {
  try {
    return today("Asia/Dhaka");
  } catch {
    return today(getLocalTimeZone());
  }
};

export default function DatePickerComponent() {
  const journeyDateGenerator = useJourneyStore(
    (state) => state.journeyDateGenerator
  );
  const pickedDate = useJourneyStore((state) => state.pickedDate);
  const setPickedDate = useJourneyStore((state) => state.setPickedDate);
  const journeyDate = useJourneyStore((state) => state.journeyDate);

  useEffect(() => {
    if (journeyDate) return;
    const currentDate = getDhakaToday();
    journeyDateGenerator(currentDate);
    setPickedDate(currentDate);
  }, [journeyDate, journeyDateGenerator, setPickedDate]);

  const dhakaToday = getDhakaToday();

  return (
    <DatePicker
      className="w-full min-w-0"
      variant="bordered"
      size="sm"
      label="Journey Date"
      classNames={{
        inputWrapper:
          "bg-rail-raised border-rail-input hover:border-rail-border-strong focus-within:border-nord-frost rounded-md",
        label: "!text-rail-muted text-[11px]",
        segment:
          "text-rail-ink data-[editable=false]:text-rail-subtle data-[placeholder=true]:text-rail-subtle",
        selectorButton: "text-rail-muted hover:text-rail-ink",
        selectorIcon: "text-rail-muted",
      }}
      calendarProps={{
        classNames: {
          base: "bg-rail-popover text-rail-ink shadow-none",
          headerWrapper: "bg-rail-popover pt-3 pb-2",
          title: "text-rail-ink font-semibold",
          prevButton: "text-rail-muted hover:text-rail-ink hover:bg-rail-hover",
          nextButton: "text-rail-muted hover:text-rail-ink hover:bg-rail-hover",
          gridHeader: "bg-rail-popover border-b border-rail-border shadow-none",
          gridHeaderCell: "text-rail-subtle font-semibold",
          cellButton:
            "text-rail-ink data-[hover=true]:bg-rail-hover data-[hover=true]:text-rail-ink data-[selected=true]:bg-[var(--rail-btn-bottom)] data-[selected=true]:text-[var(--rail-btn-ink)] data-[selected=true]:font-semibold data-[disabled=true]:text-rail-subtle/50 data-[unavailable=true]:text-rail-subtle/50 data-[outside-month=true]:text-rail-subtle/45",
        },
      }}
      popoverProps={{
        motionProps: POPOVER_FAST_MOTION_PROPS,
        classNames: {
          content:
            "max-w-[calc(100vw-16px)] bg-rail-popover border border-rail-border-strong shadow-xl rounded-lg p-0 overflow-hidden",
        },
      }}
      //@ts-ignore
      value={pickedDate ? pickedDate : dhakaToday}
      minValue={dhakaToday}
      onChange={(newDate: DateValue | null) => {
        const effectiveDate = newDate ?? getDhakaToday();
        journeyDateGenerator(effectiveDate);
        setPickedDate(effectiveDate);
      }}
    />
  );
}
