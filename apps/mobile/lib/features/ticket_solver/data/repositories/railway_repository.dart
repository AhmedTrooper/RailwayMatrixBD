import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../auth/domain/auth_credentials.dart';
import '../../domain/entities/cached_segment.dart';
import '../../domain/entities/route_search_models.dart';
import '../../domain/entities/train_route_info.dart';
import '../../domain/services/route_search_engine.dart';
import '../datasources/railway_api_datasource.dart';
import '../datasources/seat_cache_database.dart';

sealed class TrainListFetchResult {
  const TrainListFetchResult();
}

final class TrainListFetchSuccess extends TrainListFetchResult {
  const TrainListFetchSuccess({required this.trainNames, required this.parsed});

  final List<String> trainNames;
  final ParsedTripsPayloadResult parsed;
}

final class TrainListFetchFailure extends TrainListFetchResult {
  const TrainListFetchFailure({required this.title, required this.message});
  final String title;
  final String message;
}

final class TrainListFetchCancelled extends TrainListFetchResult {
  const TrainListFetchCancelled();
}

sealed class TrainRouteFetchResult {
  const TrainRouteFetchResult();
}

final class TrainRouteFetchSuccess extends TrainRouteFetchResult {
  const TrainRouteFetchSuccess({required this.routeInfo});
  final TrainRouteInfo routeInfo;
}

final class TrainRouteFetchFailure extends TrainRouteFetchResult {
  const TrainRouteFetchFailure({required this.title, required this.message});
  final String title;
  final String message;
}

final class TrainRouteFetchCancelled extends TrainRouteFetchResult {
  const TrainRouteFetchCancelled();
}

class RailwayRepository {
  const RailwayRepository({required this._api, required this._cache});

  final RailwayApiDatasource _api;
  final SeatCacheDatabase _cache;

  Future<CachedSegmentRecord?> getCachedSegment(
    String trainModel,
    String parentDepartureDate,
    String fromCity,
    String toCity,
  ) => _cache.getSegment(trainModel, parentDepartureDate, fromCity, toCity);

  Future<void> clearSeatCache() => _cache.clearAll();

  Future<TrainListFetchResult> fetchAvailableTrains({
    required String origin,
    required String destination,
    required String journeyDateIso,
    required AuthCredentials auth,
    required CancelToken cancelToken,
  }) async {
    try {
      final response = await _api.searchTrips(
        fromCity: origin,
        toCity: destination,
        boardingIsoDate: journeyDateIso,
        auth: auth,
        cancelToken: cancelToken,
      );

      if (cancelToken.isCancelled) return const TrainListFetchCancelled();

      final status = response.statusCode ?? 0;
      if (status == 401 || status == 403) {
        return const TrainListFetchFailure(
          title: 'Unauthorized',
          message: 'HTTP 401/403. Re-copy a fresh Token, SSDK, and UUDID from eticket.railway.gov.bd after login.',
        );
      }
      if (status != 200) {
        return TrainListFetchFailure(
          title: 'Request failed',
          message: 'Server returned HTTP $status. Check credentials or retry.',
        );
      }

      final body = response.data;
      if (body is! Map<String, dynamic> ||
          body['data'] is! Map<String, dynamic> ||
          (body['data'] as Map<String, dynamic>)['trains'] is! List) {
        return const TrainListFetchFailure(
          title: 'Unexpected response',
          message: 'Server returned an invalid train list. Refresh session credentials or try again.',
        );
      }

      final rawTrains =
          (body['data'] as Map<String, dynamic>)['trains'] as List<dynamic>;
      final trainNames = rawTrains
          .whereType<Map<String, dynamic>>()
          .map((t) => (t['trip_number'] ?? '').toString().trim())
          .where((name) => name.isNotEmpty)
          .toList(growable: false);

      final parsed = await _cache.parseAndCacheTripsPayload(
        json: body,
        queriedFrom: origin,
        queriedTo: destination,
        queriedBoardingIso: journeyDateIso,
      );

      if (cancelToken.isCancelled) return const TrainListFetchCancelled();

      return TrainListFetchSuccess(trainNames: trainNames, parsed: parsed);
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || cancelToken.isCancelled) {
        return const TrainListFetchCancelled();
      }
      return TrainListFetchFailure(
        title: 'Network error',
        message: e.message ?? 'Unable to reach Bangladesh Railway API.',
      );
    } catch (e) {
      if (cancelToken.isCancelled) return const TrainListFetchCancelled();
      return TrainListFetchFailure(
        title: 'Request error',
        message: e.toString(),
      );
    }
  }

  Future<TrainRouteFetchResult> fetchTrainRoute({
    required String trainModel,
    required String departureDateIso,
    required CancelToken cancelToken,
  }) async {
    try {
      final response = await _api.fetchTrainRoute(
        trainModel: trainModel,
        departureDateIso: departureDateIso,
        cancelToken: cancelToken,
      );

      if (cancelToken.isCancelled) return const TrainRouteFetchCancelled();

      if ((response.statusCode ?? 0) != 200) {
        return const TrainRouteFetchFailure(
          title: 'Route request failed',
          message: 'Check if train name and date are valid, then try again.',
        );
      }

      final body = response.data;
      if (body is! Map<String, dynamic> ||
          body['data'] is! Map<String, dynamic>) {
        return const TrainRouteFetchFailure(
          title: 'Route unavailable',
          message: 'No valid stop list returned for this train and date.',
        );
      }

      final routeInfo = TrainRouteInfo.fromJson(
        body['data'] as Map<String, dynamic>,
      );
      if (routeInfo.stops.length < 2) {
        return const TrainRouteFetchFailure(
          title: 'Route unavailable',
          message: 'No valid stop list returned for this train and date. Try another date or train.',
        );
      }

      return TrainRouteFetchSuccess(routeInfo: routeInfo);
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || cancelToken.isCancelled) {
        return const TrainRouteFetchCancelled();
      }
      return TrainRouteFetchFailure(
        title: 'Network error',
        message: e.message ?? 'Unable to fetch train stops.',
      );
    } catch (e) {
      if (cancelToken.isCancelled) return const TrainRouteFetchCancelled();
      return TrainRouteFetchFailure(
        title: 'Error occurred',
        message: e.toString(),
      );
    }
  }

  Future<PairFetchOutcome> fetchSegmentPair({
    required String fromCity,
    required String toCity,
    required String boardingIso,
    required String trainModel,
    required String tripNumber,
    required String parentDepartureDate,
    required AuthCredentials auth,
    required SearchCancellationToken cancelToken,
  }) async {
    final dioCancel = CancelToken();
    void onCancel() {
      if (!dioCancel.isCancelled) dioCancel.cancel('Search stopped');
    }

    cancelToken.addListener(onCancel);
    try {
      final response = await _api.searchTrips(
        fromCity: fromCity,
        toCity: toCity,
        boardingIsoDate: boardingIso,
        auth: auth,
        cancelToken: dioCancel,
      );

      if (cancelToken.isCancelled) return const PairFetchAborted();

      final status = response.statusCode ?? 0;
      if (status == 401 || status == 403) {
        return PairFetchAuthError(
          httpStatus: status,
          message: 'Authentication failed. Refresh Token, SSDK, and UUDID from eticket.railway.gov.bd and try again.',
        );
      }
      if (status == 429) {
        return PairFetchRateLimited(
          httpStatus: status,
          message: 'Railway rate-limited this request (HTTP 429). Search stopped immediately to protect your account.',
        );
      }
      if (status != 200) {
        return PairFetchTransientError(
          message: '$fromCity → $toCity returned HTTP $status',
        );
      }

      final parsed = await _cache.parseAndCacheTripsPayload(
        json: response.data,
        queriedFrom: fromCity,
        queriedTo: toCity,
        queriedBoardingIso: boardingIso,
        expectedTarget: ExpectedTrainTarget(
          trainModel: trainModel,
          tripNumber: tripNumber,
          parentDepartureDate: parentDepartureDate,
        ),
      );

      if (cancelToken.isCancelled) return const PairFetchAborted();

      if (parsed.targetRecord == null) {
        return const PairFetchTransientError(
          message: 'Unable to parse response for target train.',
        );
      }

      return PairFetchOk(
        record: parsed.targetRecord!,
        recommendations: parsed.recommendations,
      );
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || cancelToken.isCancelled) {
        return const PairFetchAborted();
      }
      return PairFetchTransientError(
        message: e.message ?? 'Network request failed',
      );
    } catch (e) {
      if (cancelToken.isCancelled) return const PairFetchAborted();
      return PairFetchTransientError(message: e.toString());
    } finally {
      cancelToken.removeListener(onCancel);
    }
  }
}

final railwayRepositoryProvider = Provider<RailwayRepository>((ref) {
  return RailwayRepository(
    api: ref.watch(railwayApiDatasourceProvider),
    cache: ref.watch(seatCacheDatabaseProvider),
  );
});
