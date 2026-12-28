import 'package:flutter_test/flutter_test.dart';
import 'package:railwaymatrixbd/core/utils/journey_dates.dart';

void main() {
  group('journey_dates overnight & booking window math', () {
    test('computes overnight offsets for DHUMKETU EXPRESS (770)', () {
      final stops = [
        (arrivalTime: null, departureTime: '11:20 pm BST'),
        (arrivalTime: '11:40 pm BST', departureTime: '11:42 pm BST'),
        (arrivalTime: '12:05 am BST', departureTime: '12:07 am BST'),
        (arrivalTime: '04:40 am BST', departureTime: null),
      ];
      final offsets = computeDayOffsets(stops);
      expect(offsets, [0, 0, 1, 1]);
      expect(stopBoardingIsoDate('2026-12-27', offsets, 2, 0), '2026-12-28');
      expect(
        expectedParentDepartureDate('2026-12-28', offsets, 2),
        '2026-12-27',
      );
    });

    test(
      'ignores small backwards timetable typos (<= 180 min) and null times',
      () {
        final stops = [
          (arrivalTime: null, departureTime: '04:00 pm BST'),
          (arrivalTime: null, departureTime: null),
          (arrivalTime: '07:02 pm BST', departureTime: '07:00 pm BST'),
          (arrivalTime: '09:15 pm BST', departureTime: null),
        ];
        expect(computeDayOffsets(stops), [0, 0, 0, 0]);
      },
    );

    test('follows official 10d -> Dec 29-31 freeze -> 7d booking window', () {
      expect(maxBookableIsoDate('2026-12-27'), '2027-01-06');
      expect(maxBookableIsoDate('2026-12-28'), '2027-01-07');
      expect(maxBookableIsoDate('2026-12-29'), '2027-01-07');
      expect(maxBookableIsoDate('2026-12-31'), '2027-01-07');
      expect(maxBookableIsoDate('2027-01-01'), '2027-01-08');
      expect(isIsoDateBeyondBookingWindow('2027-01-08', '2026-12-28'), isTrue);
      expect(bookingOpensOnDate('2027-01-08'), '01-Jan-2027');
    });

    test('detects train off-day from running days list', () {
      // 2026-12-29 is Tuesday
      expect(
        isParentDateOffDay('2026-12-29', [
          'Fri',
          'Sat',
          'Sun',
          'Mon',
          'Wed',
          'Thu',
        ]),
        isTrue,
      );
      expect(
        isParentDateOffDay('2026-12-28', [
          'Fri',
          'Sat',
          'Sun',
          'Mon',
          'Wed',
          'Thu',
        ]),
        isFalse,
      );
    });
  });
}
