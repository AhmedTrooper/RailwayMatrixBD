import 'package:flutter_test/flutter_test.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/cached_segment.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/route_search_models.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/seat_type.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/services/route_search_engine.dart';

SeatType _seat({int online = 5, int offline = 0, String fare = '150'}) =>
    SeatType(
      type: 'S_CHAIR',
      fare: fare,
      vatAmount: 0,
      seatCounts: SeatCounts(online: online, offline: offline),
    );

CachedSegmentRecord _record({
  required String from,
  required String to,
  required List<SeatType> seats,
  String boardingDate = '2026-12-28',
  int fetchedAt = 1000000,
}) => CachedSegmentRecord(
  trainModel: '760',
  parentDepartureDate: '2026-12-28',
  fromCity: from.toLowerCase(),
  toCity: to.toLowerCase(),
  boardingDate: boardingDate,
  tripNumber: 'PADMA EXPRESS (760)',
  seats: seats,
  fetchedAt: fetchedAt,
);

void main() {
  final stops = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];

  group('findBestSegmentedRoute K = 1..4 sequential solver', () {
    test(
      'direct A -> K takes 1 call, 0 on cached repeat, 1 on Force Refresh',
      () async {
        final cache = <String, CachedSegmentRecord>{};
        final calls = <String>[];

        RouteSearchDependencies makeDeps() => RouteSearchDependencies(
          getCache: (m, p, f, t) async => cache['$f-$t'],
          fetchPair:
              ({
                required fromCity,
                required toCity,
                required boardingIso,
                required trainModel,
                required tripNumber,
                required parentDepartureDate,
                required cancelToken,
              }) async {
                calls.add('$fromCity-$toCity');
                final rec = _record(
                  from: fromCity,
                  to: toCity,
                  seats: [_seat(online: 4)],
                );
                cache['$fromCity-$toCity'] = rec;
                return PairFetchOk(record: rec, recommendations: const []);
              },
          sleep: (_, _) async {},
          todayDhaka: '2026-12-27',
        );

        final r1 = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: stops,
            stopDayOffsets: List.filled(stops.length, 0),
            startIndex: 0,
            endIndex: 10,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            cancelToken: SearchCancellationToken(),
          ),
          makeDeps(),
        );
        expect(r1.status, SearchOutcomeStatus.found);
        expect(r1.pathIndices, [0, 10]);
        expect(r1.apiCalls, 1);
        expect(r1.cacheHits, 0);

        final r2 = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: stops,
            stopDayOffsets: List.filled(stops.length, 0),
            startIndex: 0,
            endIndex: 10,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            cancelToken: SearchCancellationToken(),
          ),
          makeDeps(),
        );
        expect(r2.status, SearchOutcomeStatus.found);
        expect(r2.apiCalls, 0);
        expect(r2.cacheHits, 1);

        final r3 = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: stops,
            stopDayOffsets: List.filled(stops.length, 0),
            startIndex: 0,
            endIndex: 10,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            forceRefresh: true,
            cancelToken: SearchCancellationToken(),
          ),
          makeDeps(),
        );
        expect(r3.apiCalls, 1);
        expect(r3.cacheHits, 0);
        expect(calls, ['A-K', 'A-K']);
      },
    );

    test(
      '2-ticket A -> H -> K takes exact 5 calls and marks J, I as dead',
      () async {
        final available = {'H-K', 'A-H'};
        final result = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: stops,
            stopDayOffsets: List.filled(stops.length, 0),
            startIndex: 0,
            endIndex: 10,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            cancelToken: SearchCancellationToken(),
          ),
          RouteSearchDependencies(
            getCache: (_, _, _, _) async => null,
            fetchPair:
                ({
                  required fromCity,
                  required toCity,
                  required boardingIso,
                  required trainModel,
                  required tripNumber,
                  required parentDepartureDate,
                  required cancelToken,
                }) async {
                  final ok = available.contains('$fromCity-$toCity');
                  return PairFetchOk(
                    record: _record(
                      from: fromCity,
                      to: toCity,
                      seats: ok ? [_seat(online: 2)] : const [],
                    ),
                    recommendations: const [],
                  );
                },
            sleep: (_, _) async {},
            todayDhaka: '2026-12-27',
          ),
        );

        expect(result.status, SearchOutcomeStatus.found);
        expect(result.pathIndices, [0, 7, 10]);
        expect(result.apiCalls, 5);
        expect(result.deadStopIndices, [8, 9]);
      },
    );

    test(
      'treats counter-only seats (online: 0, offline: 10) as available',
      () async {
        final result = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: const ['A', 'B'],
            stopDayOffsets: const [0, 0],
            startIndex: 0,
            endIndex: 1,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            cancelToken: SearchCancellationToken(),
          ),
          RouteSearchDependencies(
            getCache: (_, _, _, _) async => null,
            fetchPair:
                ({
                  required fromCity,
                  required toCity,
                  required boardingIso,
                  required trainModel,
                  required tripNumber,
                  required parentDepartureDate,
                  required cancelToken,
                }) async => PairFetchOk(
                  record: _record(
                    from: fromCity,
                    to: toCity,
                    seats: [_seat(online: 0, offline: 10)],
                  ),
                  recommendations: const [],
                ),
            sleep: (_, _) async {},
            todayDhaka: '2026-12-27',
          ),
        );
        expect(result.status, SearchOutcomeStatus.found);
        expect(result.segments.single.totalAvailableSeats, 10);
      },
    );

    test(
      'aborts immediately on HTTP 429 and records 1s/2s pacing on retries',
      () async {
        final sleeps = <int>[];
        var callIdx = 0;

        final res429 = await findBestSegmentedRoute(
          RouteSearchInput(
            routeList: const ['A', 'B', 'C'],
            stopDayOffsets: const [0, 0, 0],
            startIndex: 0,
            endIndex: 2,
            journeyDateIso: '2026-12-28',
            trainModel: '760',
            tripNumber: 'PADMA EXPRESS (760)',
            parentDepartureDate: '2026-12-28',
            cancelToken: SearchCancellationToken(),
          ),
          RouteSearchDependencies(
            getCache: (_, _, _, _) async => null,
            fetchPair:
                ({
                  required fromCity,
                  required toCity,
                  required boardingIso,
                  required trainModel,
                  required tripNumber,
                  required parentDepartureDate,
                  required cancelToken,
                }) async {
                  callIdx++;
                  if (callIdx == 1) {
                    return const PairFetchTransientError(message: 'timeout');
                  }
                  if (callIdx == 2) {
                    return PairFetchOk(
                      record: _record(
                        from: fromCity,
                        to: toCity,
                        seats: const [],
                      ),
                      recommendations: const [],
                    );
                  }
                  return const PairFetchRateLimited(
                    httpStatus: 429,
                    message: 'rate limited',
                  );
                },
            sleep: (ms, _) async => sleeps.add(ms),
            todayDhaka: '2026-12-27',
          ),
        );

        expect(res429.status, SearchOutcomeStatus.rateLimited);
        expect(sleeps, [kRetryCallDelayMs, kNormalCallDelayMs]);
      },
    );

    test('cancellation stops immediately with empty segments', () async {
      final token = SearchCancellationToken()..cancel();
      final res = await findBestSegmentedRoute(
        RouteSearchInput(
          routeList: const ['A', 'B'],
          stopDayOffsets: const [0, 0],
          startIndex: 0,
          endIndex: 1,
          journeyDateIso: '2026-12-28',
          trainModel: '760',
          tripNumber: 'PADMA EXPRESS (760)',
          parentDepartureDate: '2026-12-28',
          cancelToken: token,
        ),
        RouteSearchDependencies(
          getCache: (_, _, _, _) async => null,
          fetchPair: ({
            required fromCity,
            required toCity,
            required boardingIso,
            required trainModel,
            required tripNumber,
            required parentDepartureDate,
            required cancelToken,
          }) async => const PairFetchAborted(),
          todayDhaka: '2026-12-27',
        ),
      );

      expect(res.status, SearchOutcomeStatus.stopped);
      expect(res.segments, isEmpty);
    });
  });
}
