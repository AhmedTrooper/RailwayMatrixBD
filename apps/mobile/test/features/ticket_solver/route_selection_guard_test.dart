import 'package:flutter_test/flutter_test.dart';
import 'package:railwaymatrixbd/core/utils/city_normalizer.dart';
import 'package:railwaymatrixbd/features/ticket_solver/data/datasources/seat_cache_database.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/cached_segment.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/services/route_selection_guard.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  group('route selection guard & seat cache', () {
    test('rejects stale route when train or journey date changes', () {
      expect(
        isLoadedRouteMatchingSelection(
          userTrainModel: '760',
          userTrainName: 'PADMA EXPRESS (760)',
          journeyDate: '2026-12-28',
          routeList: const ['Rajshahi', 'Dhaka'],
          loadedRouteTrainModel: '760',
          loadedRouteTrainName: 'PADMA EXPRESS (760)',
          loadedRouteDate: '2026-12-28',
        ),
        isTrue,
      );
      expect(
        isLoadedRouteMatchingSelection(
          userTrainModel: '754',
          userTrainName: 'SILKCITY EXPRESS (754)',
          journeyDate: '2026-12-28',
          routeList: const ['Rajshahi', 'Dhaka'],
          loadedRouteTrainModel: '760',
          loadedRouteTrainName: 'PADMA EXPRESS (760)',
          loadedRouteDate: '2026-12-28',
        ),
        isFalse,
      );
      expect(
        isLoadedRouteMatchingSelection(
          userTrainModel: '760',
          userTrainName: 'PADMA EXPRESS (760)',
          journeyDate: '2026-12-29',
          routeList: const ['Rajshahi', 'Dhaka'],
          loadedRouteTrainModel: '760',
          loadedRouteTrainName: 'PADMA EXPRESS (760)',
          loadedRouteDate: '2026-12-28',
        ),
        isFalse,
      );
    });

    test('does not cache malformed HTTP 200 payload as 0 seats', () async {
      SharedPreferences.setMockInitialValues({});
      final prefs = await SharedPreferences.getInstance();
      final db = SeatCacheDatabase(prefs: prefs);

      final res = await db.parseAndCacheTripsPayload(
        json: {'data': null, 'error': 'session expired'},
        queriedFrom: 'Rajshahi',
        queriedTo: 'Dhaka',
        queriedBoardingIso: '2026-12-28',
        expectedTarget: const ExpectedTrainTarget(
          trainModel: '760',
          tripNumber: 'PADMA EXPRESS (760)',
          parentDepartureDate: '2026-12-28',
        ),
      );
      expect(res.targetRecord, isNull);
      expect(
        await db.getSegment('760', '2026-12-28', 'Rajshahi', 'Dhaka'),
        isNull,
      );
    });

    test('normalizes underscores and spaces in city search', () {
      expect(normalizeCity('Boral_Bridge'), normalizeCity('Boral Bridge'));
      expect(matchesSearchQuery('Boral_Bridge', 'boral bridge'), isTrue);
      expect(extractTrainModelNumber('PADMA EXPRESS (760)'), '760');
    });
  });
}
