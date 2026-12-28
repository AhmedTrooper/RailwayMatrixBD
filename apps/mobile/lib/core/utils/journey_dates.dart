const List<String> _months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const List<String> _weekdaysShort = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

/// Official Bangladesh Railway advance booking window transition:
/// - Up to 28 Dec 2026: 10 days ahead
/// - 29–31 Dec 2026: transition freeze (max stays 07 Jan 2027)
/// - From 01 Jan 2027 onward: 7 days ahead (on 01 Jan 2027, 08 Jan 2027 opens)
const int oldBookingWindowDays = 10;
const int newBookingWindowDays = 7;
const String newWindowEffectiveDate = '2027-01-01';
const String freezeMaxJourneyDate = '2027-01-07';

/// Parses `"12:49 am BST"` -> minutes since midnight, or `null` if unreadable.
int? _toMinutes(String? value) {
  if (value == null) return null;
  final match = RegExp(
    r'^(\d{1,2}):(\d{2})\s*([ap])m',
    caseSensitive: false,
  ).firstMatch(value.trim());
  if (match == null) return null;
  final rawHour = int.parse(match.group(1)!);
  final minute = int.parse(match.group(2)!);
  final isPm = match.group(3)!.toLowerCase() == 'p';
  return ((rawHour % 12) + (isPm ? 12 : 0)) * 60 + minute;
}

/// Computes day offsets after stop 0's departure date for every stop in a train route.
/// Tolerant of individual missing/unreadable stop times and ignores small backwards
/// timetable typos (`<= 180` minutes) so only genuine midnight crossings add `+1d`.
List<int> computeDayOffsets(
  List<({String? arrivalTime, String? departureTime})> stops,
) {
  var day = 0;
  var prev = -1;
  final offsets = <int>[];

  for (var i = 0; i < stops.length; i++) {
    final s = stops[i];
    final times = [
      if (i > 0) s.arrivalTime,
      if (i < stops.length - 1) s.departureTime,
    ];
    for (final t in times) {
      if (t == null) continue;
      final min = _toMinutes(t);
      if (min == null) continue;
      if (prev != -1 && prev - min > 180) {
        day++;
      }
      if (prev == -1 || min >= prev || prev - min > 180) {
        prev = min;
      }
    }
    offsets.add(day);
  }

  return offsets;
}

DateTime parseIsoDateUtc(String iso) {
  final parts = iso.split('-');
  return DateTime.utc(
    int.parse(parts[0]),
    int.parse(parts[1]),
    int.parse(parts[2]),
  );
}

String formatIsoDate(DateTime date) {
  final y = date.year.toString().padLeft(4, '0');
  final m = date.month.toString().padLeft(2, '0');
  final d = date.day.toString().padLeft(2, '0');
  return '$y-$m-$d';
}

/// Current calendar date in Bangladesh Standard Time (`Asia/Dhaka`, UTC+06:00).
DateTime dhakaTodayDate([DateTime? nowUtc]) {
  final utc = (nowUtc ?? DateTime.now()).toUtc();
  final dhaka = utc.add(const Duration(hours: 6));
  return DateTime.utc(dhaka.year, dhaka.month, dhaka.day);
}

String dhakaTodayIso([DateTime? nowUtc]) =>
    formatIsoDate(dhakaTodayDate(nowUtc));

/// Shifts `"YYYY-MM-DD"` by [days] -> `"YYYY-MM-DD"` using UTC calendar math.
String shiftIsoDate(String iso, int days) {
  final d = parseIsoDateUtc(iso).add(Duration(days: days));
  return formatIsoDate(d);
}

/// `"YYYY-MM-DD"` -> `"DD-Mon-YYYY"` for Railway API and eTicket URLs.
String isoToRailwayDate(String iso) {
  final d = parseIsoDateUtc(iso);
  final day = d.day.toString().padLeft(2, '0');
  return '$day-${_months[d.month - 1]}-${d.year}';
}

/// Day offset of [stopIndex] relative to the user's chosen [startIndex].
int relativeStopDayOffset(List<int>? offsets, int stopIndex, int startIndex) {
  final stopDay =
      offsets != null && stopIndex >= 0 && stopIndex < offsets.length
      ? offsets[stopIndex]
      : 0;
  final startDay =
      offsets != null && startIndex >= 0 && startIndex < offsets.length
      ? offsets[startIndex]
      : 0;
  return stopDay - startDay;
}

/// `"YYYY-MM-DD"` boarding date for [stopIndex] when user picked [pickedIso] at [startIndex].
String stopBoardingIsoDate(
  String pickedIso,
  List<int>? offsets,
  int stopIndex,
  int startIndex,
) {
  return shiftIsoDate(
    pickedIso,
    relativeStopDayOffset(offsets, stopIndex, startIndex),
  );
}

/// Expected `parent_route.departure_date` (`"YYYY-MM-DD"`) for the train run at [startIndex].
String expectedParentDepartureDate(
  String pickedIso,
  List<int>? offsets,
  int startIndex,
) {
  final startOffset =
      offsets != null && startIndex >= 0 && startIndex < offsets.length
      ? offsets[startIndex]
      : 0;
  return shiftIsoDate(pickedIso, -startOffset);
}

/// Short weekday (`"Sun"`..`"Sat"`) for an ISO date (`"YYYY-MM-DD"`).
String getWeekdayShort(String isoDate) {
  final d = parseIsoDateUtc(isoDate);
  return _weekdaysShort[d.weekday - 1];
}

/// Returns `true` if [parentIsoDate]'s weekday is NOT in [runningDays] (train off-day).
bool isParentDateOffDay(String? parentIsoDate, List<String>? runningDays) {
  if (parentIsoDate == null || runningDays == null || runningDays.isEmpty) {
    return false;
  }
  final dayLower = getWeekdayShort(parentIsoDate).toLowerCase();
  return !runningDays.any((d) => d.trim().toLowerCase() == dayLower);
}

/// Latest journey date (`"YYYY-MM-DD"`) currently open for booking on [todayDhakaOverride].
String maxBookableIsoDate([String? todayDhakaOverride]) {
  final today = todayDhakaOverride ?? dhakaTodayIso();
  if (today.compareTo('2026-12-28') <= 0) {
    return shiftIsoDate(today, oldBookingWindowDays);
  }
  if (today.compareTo(newWindowEffectiveDate) < 0) {
    return freezeMaxJourneyDate;
  }
  return shiftIsoDate(today, newBookingWindowDays);
}

/// `true` if [isoDate] is further ahead than tickets can currently be booked.
bool isIsoDateBeyondBookingWindow(
  String isoDate, [
  String? todayDhakaOverride,
]) {
  return isoDate.compareTo(maxBookableIsoDate(todayDhakaOverride)) > 0;
}

/// Date (`"DD-Mon-YYYY"`) when tickets for [isoDate] open for booking.
String bookingOpensOnDate(String isoDate) {
  if (isoDate.compareTo(freezeMaxJourneyDate) <= 0) {
    return isoToRailwayDate(shiftIsoDate(isoDate, -oldBookingWindowDays));
  }
  return isoToRailwayDate(shiftIsoDate(isoDate, -newBookingWindowDays));
}
