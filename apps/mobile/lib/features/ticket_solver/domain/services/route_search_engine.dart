import 'dart:async';

import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../entities/cached_segment.dart';
import '../entities/route_search_models.dart';
import '../entities/seat_type.dart';

const int kMaxSegments = 4;
const int kNormalCallDelayMs = 1000;
const int kRetryCallDelayMs = 2000;

/// Lightweight cancellation token decoupled from Dio so pure unit tests need no HTTP layer.
class SearchCancellationToken {
  bool _isCancelled = false;
  final List<void Function()> _listeners = [];

  bool get isCancelled => _isCancelled;

  void cancel() {
    if (_isCancelled) return;
    _isCancelled = true;
    for (final listener in List<void Function()>.from(_listeners)) {
      listener();
    }
    _listeners.clear();
  }

  void addListener(void Function() listener) {
    if (_isCancelled) {
      listener();
      return;
    }
    _listeners.add(listener);
  }

  void removeListener(void Function() listener) {
    _listeners.remove(listener);
  }
}

typedef CacheLookupFn = Future<CachedSegmentRecord?> Function(
  String trainModel,
  String parentDepartureDate,
  String fromCity,
  String toCity,
);

typedef PairFetchFn = Future<PairFetchOutcome> Function({
  required String fromCity,
  required String toCity,
  required String boardingIso,
  required String trainModel,
  required String tripNumber,
  required String parentDepartureDate,
  required SearchCancellationToken cancelToken,
});

typedef AbortableSleepFn = Future<void> Function(
  int ms,
  SearchCancellationToken cancelToken,
);

class RouteSearchDependencies {
  const RouteSearchDependencies({
    required this.getCache,
    required this.fetchPair,
    this.sleep,
    this.normalDelayMs = kNormalCallDelayMs,
    this.retryDelayMs = kRetryCallDelayMs,
    this.todayDhaka,
  });

  final CacheLookupFn getCache;
  final PairFetchFn fetchPair;
  final AbortableSleepFn? sleep;
  final int normalDelayMs;
  final int retryDelayMs;
  final String? todayDhaka;
}

class RouteSearchInput {
  const RouteSearchInput({
    required this.routeList,
    required this.stopDayOffsets,
    required this.startIndex,
    required this.endIndex,
    required this.journeyDateIso,
    required this.trainModel,
    required this.tripNumber,
    required this.parentDepartureDate,
    required this.cancelToken,
    this.forceRefresh = false,
    this.initialRecommendations = const [],
    this.onProgress,
  });

  final List<String> routeList;
  final List<int>? stopDayOffsets;
  final int startIndex;
  final int endIndex;
  final String journeyDateIso;
  final String trainModel;
  final String tripNumber;
  final String parentDepartureDate;
  final bool forceRefresh;
  final List<RecommendationHint> initialRecommendations;
  final SearchCancellationToken cancelToken;
  final void Function(SearchProgress progress)? onProgress;
}

class _StoppedSignal implements Exception {
  const _StoppedSignal();
}

Future<void> _defaultSleep(int ms, SearchCancellationToken token) {
  if (token.isCancelled) {
    return Future.error(const _StoppedSignal());
  }
  final completer = Completer<void>();
  late final Timer timer;
  void onCancel() {
    timer.cancel();
    if (!completer.isCompleted) {
      completer.completeError(const _StoppedSignal());
    }
  }

  timer = Timer(Duration(milliseconds: ms), () {
    token.removeListener(onCancel);
    if (!completer.isCompleted) {
      completer.complete();
    }
  });
  token.addListener(onCancel);
  return completer.future;
}

String _edgeKey(int i, int j) => '$i-$j';

int _sumAvailableSeats(List<SeatType> seats) =>
    seats.fold(0, (acc, s) => acc + s.totalSeats);

bool _hasAvailableSeats(List<SeatType> seats) => seats.any((s) => s.hasSeats);

RouteSegmentResult _buildSegmentFromEdge(CheckedEdge edge) =>
    RouteSegmentResult(
      fromIndex: edge.fromIndex,
      toIndex: edge.toIndex,
      fromCity: edge.fromCity,
      toCity: edge.toCity,
      boardingDate: edge.boardingDate,
      departureDateTime: edge.departureDateTime,
      arrivalDateTime: edge.arrivalDateTime,
      travelTime: edge.travelTime,
      seats: edge.seats,
      fromCache: edge.fromCache,
      fetchedAt: edge.fetchedAt,
    );

List<NotOnSaleStopInfo> _collectNotOnSaleStops(List<CheckedEdge> checkedEdges) {
  final byStop = <int, NotOnSaleStopInfo>{};
  for (final e in checkedEdges) {
    if (e.status == EdgeStatus.notOnSale &&
        e.opensOn != null &&
        !byStop.containsKey(e.fromIndex)) {
      byStop[e.fromIndex] = NotOnSaleStopInfo(
        stopIndex: e.fromIndex,
        city: e.fromCity,
        boardingDate: e.boardingDate,
        opensOn: e.opensOn!,
      );
    }
  }
  final list = byStop.values.toList()
    ..sort((a, b) => a.stopIndex.compareTo(b.stopIndex));
  return list;
}

/// Sequential K = 1..4 segmented route finder with suffix dead-end pruning,
/// recommendation hints, 1s pacing / 2s single retry, immediate 401/429 stop,
/// and booking-window date guard.
Future<RouteSearchResult> findBestSegmentedRoute(
  RouteSearchInput input,
  RouteSearchDependencies deps,
) async {
  final routeList = input.routeList;
  final startIndex = input.startIndex;
  final endIndex = input.endIndex;
  final cancelToken = input.cancelToken;
  final sleepFn = deps.sleep ?? _defaultSleep;

  if (startIndex < 0 ||
      endIndex >= routeList.length ||
      startIndex >= endIndex) {
    return const RouteSearchResult(
      status: SearchOutcomeStatus.notFound,
      segments: [],
      pathIndices: [],
      checkedEdges: [],
      deadStopIndices: [],
      notOnSaleStops: [],
      apiCalls: 0,
      cacheHits: 0,
      oldestCacheTimestamp: null,
    );
  }

  final sessionEdges = <String, CheckedEdge>{};
  final dead = <int>{};
  final discoveredRecs = <RecommendationHint>[...input.initialRecommendations];
  var apiCalls = 0;
  var cacheHits = 0;
  var hasMadeLiveCall = false;
  int? oldestCacheTimestamp;

  void emitProgress(int phase, String fromCity, String toCity, String message) {
    input.onProgress?.call(
      SearchProgress(
        phase: phase,
        maxPhases: kMaxSegments,
        currentFrom: fromCity,
        currentTo: toCity,
        apiCalls: apiCalls,
        cacheHits: cacheHits,
        deadStopCount: dead.length,
        message: message,
      ),
    );
  }

  Future<void> abortableSleep(int ms) async {
    if (cancelToken.isCancelled) throw const _StoppedSignal();
    await sleepFn(ms, cancelToken);
    if (cancelToken.isCancelled) throw const _StoppedSignal();
  }

  RouteSearchResult buildResult(
    SearchOutcomeStatus status,
    List<int> pathIndices, [
    String? errorMessage,
  ]) {
    if (status == SearchOutcomeStatus.stopped) {
      return RouteSearchResult.stopped(
        apiCalls: apiCalls,
        cacheHits: cacheHits,
        oldestCacheTimestamp: oldestCacheTimestamp,
      );
    }

    final segments = <RouteSegmentResult>[];
    for (var k = 0; k < pathIndices.length - 1; k++) {
      final edge = sessionEdges[_edgeKey(pathIndices[k], pathIndices[k + 1])];
      if (edge != null) segments.add(_buildSegmentFromEdge(edge));
    }

    final checkedEdges = sessionEdges.values.toList(growable: false);
    final deadSorted = dead.toList()..sort();

    return RouteSearchResult(
      status: status,
      segments: segments,
      pathIndices: pathIndices,
      checkedEdges: checkedEdges,
      deadStopIndices: deadSorted,
      notOnSaleStops: _collectNotOnSaleStops(checkedEdges),
      apiCalls: apiCalls,
      cacheHits: cacheHits,
      oldestCacheTimestamp: oldestCacheTimestamp,
      errorMessage: errorMessage,
    );
  }

  void recomputeDeadSuffix() {
    for (var u = endIndex - 1; u > startIndex; u--) {
      if (dead.contains(u)) continue;
      var allRightDead = true;
      for (var v = u + 1; v < endIndex; v++) {
        if (!dead.contains(v)) {
          allRightDead = false;
          break;
        }
      }
      if (!allRightDead) break;
      final tail = sessionEdges[_edgeKey(u, endIndex)];
      if (tail != null &&
          (tail.status == EdgeStatus.empty ||
              tail.status == EdgeStatus.notOnSale)) {
        dead.add(u);
      } else {
        break;
      }
    }
  }

  Future<({CheckedEdge edge, RouteSearchResult? fatal})> checkEdge(
    int i,
    int j,
    int phase,
  ) async {
    if (cancelToken.isCancelled) throw const _StoppedSignal();

    final key = _edgeKey(i, j);
    final existing = sessionEdges[key];
    if (existing != null) return (edge: existing, fatal: null);

    final fromCity = routeList[i];
    final toCity = routeList[j];
    final boardingIso = stopBoardingIsoDate(
      input.journeyDateIso,
      input.stopDayOffsets,
      i,
      startIndex,
    );

    if (isIsoDateBeyondBookingWindow(boardingIso, deps.todayDhaka)) {
      final edge = CheckedEdge(
        fromIndex: i,
        toIndex: j,
        fromCity: fromCity,
        toCity: toCity,
        boardingDate: boardingIso,
        status: EdgeStatus.notOnSale,
        fromCache: false,
        opensOn: bookingOpensOnDate(boardingIso),
        seats: const [],
        availableSeatTotal: 0,
      );
      sessionEdges[key] = edge;
      emitProgress(
        phase,
        fromCity,
        toCity,
        '${displayCityName(fromCity)} → ${displayCityName(toCity)} is not on sale yet (opens ${edge.opensOn}).',
      );
      return (edge: edge, fatal: null);
    }

    if (!input.forceRefresh) {
      final cached = await deps.getCache(
        input.trainModel,
        input.parentDepartureDate,
        fromCity,
        toCity,
      );
      if (cancelToken.isCancelled) throw const _StoppedSignal();
      if (cached != null) {
        cacheHits++;
        if (oldestCacheTimestamp == null ||
            cached.fetchedAt < oldestCacheTimestamp!) {
          oldestCacheTimestamp = cached.fetchedAt;
        }
        final available = _hasAvailableSeats(cached.seats);
        final edge = CheckedEdge(
          fromIndex: i,
          toIndex: j,
          fromCity: fromCity,
          toCity: toCity,
          boardingDate: cached.boardingDate.isNotEmpty
              ? cached.boardingDate
              : boardingIso,
          status: available ? EdgeStatus.available : EdgeStatus.empty,
          fromCache: true,
          seats: cached.seats,
          availableSeatTotal: _sumAvailableSeats(cached.seats),
          departureDateTime: cached.departureDateTime,
          arrivalDateTime: cached.arrivalDateTime,
          travelTime: cached.travelTime,
          fetchedAt: cached.fetchedAt,
        );
        sessionEdges[key] = edge;
        emitProgress(
          phase,
          fromCity,
          toCity,
          'Cache hit: ${displayCityName(fromCity)} → ${displayCityName(toCity)} '
          '(${available ? '${edge.availableSeatTotal} seats' : '0 seats'})',
        );
        return (edge: edge, fatal: null);
      }
    }

    if (hasMadeLiveCall) {
      emitProgress(
        phase,
        fromCity,
        toCity,
        'Waiting briefly before checking ${displayCityName(fromCity)} → ${displayCityName(toCity)}...',
      );
      await abortableSleep(deps.normalDelayMs);
    }

    for (var attempt = 0; attempt < 2; attempt++) {
      if (cancelToken.isCancelled) throw const _StoppedSignal();

      emitProgress(
        phase,
        fromCity,
        toCity,
        attempt == 0
            ? 'Checking ${displayCityName(fromCity)} → ${displayCityName(toCity)}...'
            : 'Retrying ${displayCityName(fromCity)} → ${displayCityName(toCity)} (attempt 2/2)...',
      );

      final outcome = await deps.fetchPair(
        fromCity: fromCity,
        toCity: toCity,
        boardingIso: boardingIso,
        trainModel: input.trainModel,
        tripNumber: input.tripNumber,
        parentDepartureDate: input.parentDepartureDate,
        cancelToken: cancelToken,
      );

      if (cancelToken.isCancelled || outcome is PairFetchAborted) {
        throw const _StoppedSignal();
      }

      if (outcome is PairFetchAuthError) {
        hasMadeLiveCall = true;
        apiCalls++;
        final errEdge = CheckedEdge(
          fromIndex: i,
          toIndex: j,
          fromCity: fromCity,
          toCity: toCity,
          boardingDate: boardingIso,
          status: EdgeStatus.error,
          fromCache: false,
          seats: const [],
          availableSeatTotal: 0,
        );
        return (
          edge: errEdge,
          fatal: buildResult(
            SearchOutcomeStatus.authError,
            const [],
            outcome.message,
          ),
        );
      }

      if (outcome is PairFetchRateLimited) {
        hasMadeLiveCall = true;
        apiCalls++;
        final errEdge = CheckedEdge(
          fromIndex: i,
          toIndex: j,
          fromCity: fromCity,
          toCity: toCity,
          boardingDate: boardingIso,
          status: EdgeStatus.error,
          fromCache: false,
          seats: const [],
          availableSeatTotal: 0,
        );
        return (
          edge: errEdge,
          fatal: buildResult(
            SearchOutcomeStatus.rateLimited,
            const [],
            outcome.message,
          ),
        );
      }

      hasMadeLiveCall = true;
      apiCalls++;

      if (outcome is PairFetchOk) {
        if (outcome.recommendations.isNotEmpty) {
          discoveredRecs.addAll(outcome.recommendations);
        }
        final record = outcome.record;
        final available = _hasAvailableSeats(record.seats);
        final edge = CheckedEdge(
          fromIndex: i,
          toIndex: j,
          fromCity: fromCity,
          toCity: toCity,
          boardingDate: record.boardingDate.isNotEmpty
              ? record.boardingDate
              : boardingIso,
          status: available ? EdgeStatus.available : EdgeStatus.empty,
          fromCache: false,
          seats: record.seats,
          availableSeatTotal: _sumAvailableSeats(record.seats),
          departureDateTime: record.departureDateTime,
          arrivalDateTime: record.arrivalDateTime,
          travelTime: record.travelTime,
          fetchedAt: record.fetchedAt,
        );
        sessionEdges[key] = edge;
        emitProgress(
          phase,
          fromCity,
          toCity,
          '${displayCityName(fromCity)} → ${displayCityName(toCity)}: '
          '${available ? '${edge.availableSeatTotal} seats' : '0 seats'}',
        );
        return (edge: edge, fatal: null);
      }

      if (attempt == 0) {
        emitProgress(
          phase,
          fromCity,
          toCity,
          'Retrying ${displayCityName(fromCity)} → ${displayCityName(toCity)} '
          'in ${(deps.retryDelayMs / 1000).round()}s...',
        );
        await abortableSleep(deps.retryDelayMs);
      }
    }

    final failedEdge = CheckedEdge(
      fromIndex: i,
      toIndex: j,
      fromCity: fromCity,
      toCity: toCity,
      boardingDate: boardingIso,
      status: EdgeStatus.error,
      fromCache: false,
      seats: const [],
      availableSeatTotal: 0,
    );
    sessionEdges[key] = failedEdge;
    return (edge: failedEdge, fatal: null);
  }

  List<int> getRecommendedMidpoints() {
    final startNorm = normalizeCity(routeList[startIndex]);
    final endNorm = normalizeCity(routeList[endIndex]);
    final cityToIndex = <String, int>{};
    for (var idx = startIndex + 1; idx < endIndex; idx++) {
      cityToIndex[normalizeCity(routeList[idx])] = idx;
    }

    final matched = <int>{};
    for (final rec in discoveredRecs) {
      final o = normalizeCity(rec.origin);
      final d = normalizeCity(rec.destination);
      if (d == endNorm && cityToIndex.containsKey(o)) {
        matched.add(cityToIndex[o]!);
      } else if (o == startNorm && cityToIndex.containsKey(d)) {
        matched.add(cityToIndex[d]!);
      }
    }
    return matched.toList()..sort((a, b) => b.compareTo(a));
  }

  try {
    // Phase 1: Direct route (1 ticket)
    final direct = await checkEdge(startIndex, endIndex, 1);
    if (direct.fatal != null) return direct.fatal!;
    if (direct.edge.status == EdgeStatus.available) {
      return buildResult(SearchOutcomeStatus.found, [startIndex, endIndex]);
    }
    if (endIndex == startIndex + 1) {
      return buildResult(SearchOutcomeStatus.notFound, const []);
    }

    // Phase 2: 2-ticket routes (A -> m -> K), tail-first with recommendation hints first
    final recommendedMids = getRecommendedMidpoints();
    final recSet = recommendedMids.toSet();
    final orderedMids = <int>[...recommendedMids];
    for (var m = endIndex - 1; m > startIndex; m--) {
      if (!recSet.contains(m)) orderedMids.add(m);
    }

    final l1Set = <int>{};
    for (final m in orderedMids) {
      if (dead.contains(m)) continue;
      final tail = await checkEdge(m, endIndex, 2);
      if (tail.fatal != null) return tail.fatal!;
      recomputeDeadSuffix();

      if (tail.edge.status == EdgeStatus.available) {
        l1Set.add(m);
        final head = await checkEdge(startIndex, m, 2);
        if (head.fatal != null) return head.fatal!;
        if (head.edge.status == EdgeStatus.available) {
          return buildResult(SearchOutcomeStatus.found, [
            startIndex,
            m,
            endIndex,
          ]);
        }
      }
    }

    final l1 = l1Set.toList()..sort((a, b) => b.compareTo(a));
    if (l1.isEmpty || l1.first <= startIndex + 1) {
      return buildResult(SearchOutcomeStatus.notFound, const []);
    }

    // Phase 3: 3-ticket routes (A -> m1 -> y -> K)
    final maxL1 = l1.first;
    final s1Set = <int>{};
    for (var m1 = maxL1 - 1; m1 > startIndex; m1--) {
      if (dead.contains(m1) || l1Set.contains(m1)) continue;
      final head = await checkEdge(startIndex, m1, 3);
      if (head.fatal != null) return head.fatal!;
      if (head.edge.status != EdgeStatus.available) continue;

      s1Set.add(m1);
      for (final y in l1) {
        if (y <= m1) continue;
        final mid = await checkEdge(m1, y, 3);
        if (mid.fatal != null) return mid.fatal!;
        if (mid.edge.status == EdgeStatus.available) {
          return buildResult(SearchOutcomeStatus.found, [
            startIndex,
            m1,
            y,
            endIndex,
          ]);
        }
      }
    }

    final s1 = s1Set.toList()..sort((a, b) => b.compareTo(a));
    if (s1.isEmpty || maxL1 - s1.last <= 1) {
      return buildResult(SearchOutcomeStatus.notFound, const []);
    }

    // Phase 4: 4-ticket routes (A -> m1 -> m2 -> y -> K)
    final minS1 = s1.last;
    for (var m2 = maxL1 - 1; m2 > minS1; m2--) {
      if (dead.contains(m2) || s1Set.contains(m2) || l1Set.contains(m2)) {
        continue;
      }

      int? matchedY;
      for (final y in l1) {
        if (y <= m2) continue;
        final tail = await checkEdge(m2, y, 4);
        if (tail.fatal != null) return tail.fatal!;
        if (tail.edge.status == EdgeStatus.available) {
          matchedY = y;
          break;
        }
      }
      if (matchedY == null) continue;

      for (final m1 in s1) {
        if (m1 >= m2) continue;
        final leg = await checkEdge(m1, m2, 4);
        if (leg.fatal != null) return leg.fatal!;
        if (leg.edge.status == EdgeStatus.available) {
          return buildResult(SearchOutcomeStatus.found, [
            startIndex,
            m1,
            m2,
            matchedY,
            endIndex,
          ]);
        }
      }
    }

    return buildResult(SearchOutcomeStatus.notFound, const []);
  } on _StoppedSignal {
    return buildResult(SearchOutcomeStatus.stopped, const []);
  }
}
