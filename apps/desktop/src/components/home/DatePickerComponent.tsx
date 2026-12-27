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
          "bg-rail-raised/90 border-rail-input hover:border-rail-border-strong focus-within:border-blue-400",
        label: "text-rail-muted",
      }}
      popoverProps={{
        motionProps: POPOVER_FAST_MOTION_PROPS,
        classNames: {
          content:
            "max-w-[calc(100vw-16px)] bg-[#0f172a] border border-slate-700/90 shadow-2xl",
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
