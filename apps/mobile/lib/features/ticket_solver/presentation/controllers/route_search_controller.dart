import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../../data/repositories/railway_repository.dart';
import '../../domain/entities/route_search_models.dart';
import '../../domain/services/route_search_engine.dart';
import 'journey_controller.dart';
import 'train_controller.dart';

@immutable
class RouteSearchState {
  const RouteSearchState({
    this.startStation,
    this.endStation,
    this.isSearching = false,
    this.progress,
    this.result,
    this.selectedSegmentIndex,
  });

  final String? startStation;
  final String? endStation;
  final bool isSearching;
  final SearchProgress? progress;
  final RouteSearchResult? result;
  final int? selectedSegmentIndex;

  RouteSearchState copyWith({
    String? Function()? startStation,
    String? Function()? endStation,
    bool? isSearching,
    SearchProgress? Function()? progress,
    RouteSearchResult? Function()? result,
    int? Function()? selectedSegmentIndex,
  }) {
    return RouteSearchState(
      startStation: startStation != null ? startStation() : this.startStation,
      endStation: endStation != null ? endStation() : this.endStation,
      isSearching: isSearching ?? this.isSearching,
      progress: progress != null ? progress() : this.progress,
      result: result != null ? result() : this.result,
      selectedSegmentIndex: selectedSegmentIndex != null
          ? selectedSegmentIndex()
          : this.selectedSegmentIndex,
    );
  }
}

int _findCityIndex(List<String> routeList, String? city) {
  if (city == null || city.isEmpty) return -1;
  final target = normalizeCity(city);
  return routeList.indexWhere((s) => normalizeCity(s) == target);
}

class RouteSearchController extends Notifier<RouteSearchState> {
  SearchCancellationToken? _cancelToken;
  int _activeRunId = 0;

  @override
  RouteSearchState build() {
    ref.onDispose(() {
      _cancelToken?.cancel();
    });

    // Keep stop range synced whenever a new train route loads or clears.
    ref.listen<TrainState>(trainControllerProvider, (prev, next) {
      if (prev == null) return;
      final routeChanged =
          prev.loadedRouteTrainModel != next.loadedRouteTrainModel ||
          prev.loadedRouteTrainName != next.loadedRouteTrainName ||
          prev.loadedRouteDate != next.loadedRouteDate ||
          prev.routeList.length != next.routeList.length;

      if (!routeChanged) return;

      _abortActiveSearch();
      if (next.routeList.length < 2) {
        state = const RouteSearchState();
        return;
      }

      final journey = ref.read(journeyControllerProvider);
      final startIdx = _findCityIndex(next.routeList, journey.originStation);
      final endIdx = _findCityIndex(next.routeList, journey.destinationStation);

      String? nextStart;
      String? nextEnd;
      if (startIdx >= 0 && startIdx < next.routeList.length - 1) {
        nextStart = next.routeList[startIdx];
        if (endIdx > startIdx) {
          nextEnd = next.routeList[endIdx];
        }
      }
      state = RouteSearchState(startStation: nextStart, endStation: nextEnd);
    });

    // Immediately abort an active search if credentials are cleared.
    ref.listen(authControllerProvider, (_, next) {
      if (!next.isComplete && (state.isSearching || _cancelToken != null)) {
        _abortActiveSearch();
        state = state.copyWith(
          isSearching: false,
          progress: () => null,
          result: () => const RouteSearchResult.stopped(),
          selectedSegmentIndex: () => null,
        );
      }
    });

    return const RouteSearchState();
  }

  void _abortActiveSearch() {
    _activeRunId++;
    _cancelToken?.cancel();
    _cancelToken = null;
  }

  void setStartStation(String? station) {
    _abortActiveSearch();
    final routeList = ref.read(trainControllerProvider).routeList;
    final startIdx = _findCityIndex(routeList, station);
    final endIdx = _findCityIndex(routeList, state.endStation);
    final nextEnd = (startIdx != -1 && endIdx != -1 && endIdx > startIdx)
        ? state.endStation
        : null;

    state = RouteSearchState(startStation: station, endStation: nextEnd);
  }

  void setEndStation(String? station) {
    _abortActiveSearch();
    state = state.copyWith(
      endStation: () => station,
      isSearching: false,
      progress: () => null,
      result: () => null,
      selectedSegmentIndex: () => null,
    );
  }

  void toggleSelectedSegment(int? index) {
    state = state.copyWith(
      selectedSegmentIndex: () =>
          state.selectedSegmentIndex == index ? null : index,
    );
  }

  void stopSearch() {
    _abortActiveSearch();
    state = state.copyWith(
      isSearching: false,
      progress: () => null,
      result: () => const RouteSearchResult.stopped(),
      selectedSegmentIndex: () => null,
    );
  }

  Future<void> startSearch({bool forceRefresh = false}) async {
    if (state.isSearching) return;
    final auth = ref.read(authControllerProvider);
    final train = ref.read(trainControllerProvider);
    final journey = ref.read(journeyControllerProvider);

    if (!auth.isComplete) return;
    if (!train.hasMatchingRoute(journey.journeyDateIso)) return;

    final startIndex = _findCityIndex(train.routeList, state.startStation);
    final endIndex = _findCityIndex(train.routeList, state.endStation);
    if (startIndex < 0 || endIndex < 0 || startIndex >= endIndex) return;

    _abortActiveSearch();
    final cancelToken = SearchCancellationToken();
    _cancelToken = cancelToken;
    final runId = _activeRunId;

    state = state.copyWith(
      isSearching: true,
      result: () => null,
      selectedSegmentIndex: () => null,
      progress: () => SearchProgress(
        phase: 1,
        maxPhases: kMaxSegments,
        currentFrom: train.routeList[startIndex],
        currentTo: train.routeList[endIndex],
        apiCalls: 0,
        cacheHits: 0,
        deadStopCount: 0,
        message: 'Preparing search...',
      ),
    );

    final computedParentDate = expectedParentDepartureDate(
      journey.journeyDateIso,
      train.stopDayOffsets,
      startIndex,
    );
    final discoveredKey =
        '${train.userTrainModel!.trim()}|${normalizeCity(train.routeList[startIndex])}|${journey.journeyDateIso}';
    final parentDepartureDate =
        train.discoveredParentDates[discoveredKey] ?? computedParentDate;

    final repo = ref.read(railwayRepositoryProvider);

    try {
      final outcome = await findBestSegmentedRoute(
        RouteSearchInput(
          routeList: train.routeList,
          stopDayOffsets: train.stopDayOffsets,
          startIndex: startIndex,
          endIndex: endIndex,
          journeyDateIso: journey.journeyDateIso,
          trainModel: train.userTrainModel!,
          tripNumber: train.userTrainName!,
          parentDepartureDate: parentDepartureDate,
          forceRefresh: forceRefresh,
          initialRecommendations: train.lastRecommendations,
          cancelToken: cancelToken,
          onProgress: (progress) {
            if (_activeRunId == runId) {
              state = state.copyWith(progress: () => progress);
            }
          },
        ),
        RouteSearchDependencies(
          getCache: repo.getCachedSegment,
          fetchPair:
              ({
                required fromCity,
                required toCity,
                required boardingIso,
                required trainModel,
                required tripNumber,
                required parentDepartureDate,
                required cancelToken,
              }) => repo.fetchSegmentPair(
                fromCity: fromCity,
                toCity: toCity,
                boardingIso: boardingIso,
                trainModel: trainModel,
                tripNumber: tripNumber,
                parentDepartureDate: parentDepartureDate,
                auth: ref.read(authControllerProvider),
                cancelToken: cancelToken,
              ),
        ),
      );

      if (_activeRunId != runId) return;
      state = state.copyWith(
        isSearching: false,
        progress: () => null,
        result: () => outcome,
        selectedSegmentIndex: () => null,
      );
    } catch (_) {
      if (_activeRunId != runId) return;
      state = state.copyWith(
        isSearching: false,
        progress: () => null,
        result: () => const RouteSearchResult.stopped(),
        selectedSegmentIndex: () => null,
      );
    } finally {
      if (_activeRunId == runId) {
        _cancelToken = null;
      }
    }
  }
}

final routeSearchControllerProvider =
    NotifierProvider<RouteSearchController, RouteSearchState>(
      RouteSearchController.new,
    );
