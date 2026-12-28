import 'package:flutter/foundation.dart';

import 'cached_segment.dart';
import 'seat_type.dart';

enum EdgeStatus { available, empty, notOnSale, error }

enum SearchOutcomeStatus { found, notFound, stopped, authError, rateLimited }

@immutable
class CheckedEdge {
  const CheckedEdge({
    required this.fromIndex,
    required this.toIndex,
    required this.fromCity,
    required this.toCity,
    required this.boardingDate,
    required this.status,
    required this.fromCache,
    required this.seats,
    required this.availableSeatTotal,
    this.opensOn,
    this.departureDateTime,
    this.arrivalDateTime,
    this.travelTime,
    this.fetchedAt,
  });

  final int fromIndex;
  final int toIndex;
  final String fromCity;
  final String toCity;
  final String boardingDate;
  final EdgeStatus status;
  final bool fromCache;
  final String? opensOn;
  final List<SeatType> seats;
  final int availableSeatTotal;
  final String? departureDateTime;
  final String? arrivalDateTime;
  final String? travelTime;
  final int? fetchedAt;
}

@immutable
class RouteSegmentResult {
  const RouteSegmentResult({
    required this.fromIndex,
    required this.toIndex,
    required this.fromCity,
    required this.toCity,
    required this.boardingDate,
    required this.seats,
    required this.fromCache,
    this.departureDateTime,
    this.arrivalDateTime,
    this.travelTime,
    this.fetchedAt,
  });

  final int fromIndex;
  final int toIndex;
  final String fromCity;
  final String toCity;
  final String boardingDate;
  final String? departureDateTime;
  final String? arrivalDateTime;
  final String? travelTime;
  final List<SeatType> seats;
  final bool fromCache;
  final int? fetchedAt;

  List<SeatType> get availableSeatsSorted {
    final list = seats.where((s) => s.hasSeats).toList()
      ..sort((a, b) => a.totalFare.compareTo(b.totalFare));
    return list;
  }

  double? get minAvailableFare {
    final avail = availableSeatsSorted;
    if (avail.isEmpty) return null;
    return avail.first.totalFare;
  }

  int get totalAvailableSeats =>
      seats.fold(0, (sum, seat) => sum + seat.totalSeats);
}

@immutable
class NotOnSaleStopInfo {
  const NotOnSaleStopInfo({
    required this.stopIndex,
    required this.city,
    required this.boardingDate,
    required this.opensOn,
  });

  final int stopIndex;
  final String city;
  final String boardingDate;
  final String opensOn;
}

@immutable
class SearchProgress {
  const SearchProgress({
    required this.phase,
    required this.maxPhases,
    required this.currentFrom,
    required this.currentTo,
    required this.apiCalls,
    required this.cacheHits,
    required this.deadStopCount,
    required this.message,
  });

  final int phase;
  final int maxPhases;
  final String currentFrom;
  final String currentTo;
  final int apiCalls;
  final int cacheHits;
  final int deadStopCount;
  final String message;
}

@immutable
class RouteSearchResult {
  const RouteSearchResult({
    required this.status,
    required this.segments,
    required this.pathIndices,
    required this.checkedEdges,
    required this.deadStopIndices,
    required this.notOnSaleStops,
    required this.apiCalls,
    required this.cacheHits,
    required this.oldestCacheTimestamp,
    this.errorMessage,
  });

  const RouteSearchResult.stopped({
    this.apiCalls = 0,
    this.cacheHits = 0,
    this.oldestCacheTimestamp,
  }) : status = SearchOutcomeStatus.stopped,
       segments = const [],
       pathIndices = const [],
       checkedEdges = const [],
       deadStopIndices = const [],
       notOnSaleStops = const [],
       errorMessage = null;

  final SearchOutcomeStatus status;
  final List<RouteSegmentResult> segments;
  final List<int> pathIndices;
  final List<CheckedEdge> checkedEdges;
  final List<int> deadStopIndices;
  final List<NotOnSaleStopInfo> notOnSaleStops;
  final int apiCalls;
  final int cacheHits;
  final int? oldestCacheTimestamp;
  final String? errorMessage;

  double get totalMinFare =>
      segments.fold(0, (sum, seg) => sum + (seg.minAvailableFare ?? 0));
}

sealed class PairFetchOutcome {
  const PairFetchOutcome();
}

final class PairFetchOk extends PairFetchOutcome {
  const PairFetchOk({required this.record, required this.recommendations});

  final CachedSegmentRecord record;
  final List<RecommendationHint> recommendations;
}

final class PairFetchAuthError extends PairFetchOutcome {
  const PairFetchAuthError({required this.httpStatus, required this.message});
  final int httpStatus;
  final String message;
}

final class PairFetchRateLimited extends PairFetchOutcome {
  const PairFetchRateLimited({required this.httpStatus, required this.message});
  final int httpStatus;
  final String message;
}

final class PairFetchTransientError extends PairFetchOutcome {
  const PairFetchTransientError({required this.message});
  final String message;
}

final class PairFetchAborted extends PairFetchOutcome {
  const PairFetchAborted();
}
