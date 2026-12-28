import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../../data/repositories/railway_repository.dart';
import '../../domain/entities/cached_segment.dart';
import '../../domain/entities/train_route_info.dart';
import '../../domain/services/route_selection_guard.dart';
import 'journey_controller.dart';

@immutable
class TrainFeedbackMessage {
  const TrainFeedbackMessage({
    required this.title,
    required this.message,
    required this.isError,
    this.isWarning = false,
  });

  final String title;
  final String message;
  final bool isError;
  final bool isWarning;
}

@immutable
class TrainState {
  const TrainState({
    this.userTrainList = const [],
    this.userTrainName,
    this.userTrainModel,
    this.routeInfo,
    this.routeList = const [],
    this.stopDayOffsets,
    this.loadedRouteTrainModel,
    this.loadedRouteTrainName,
    this.loadedRouteDate,
    this.hasSearchedTrains = false,
    this.isTrainListLoading = false,
    this.isRouteLoading = false,
    this.lastRecommendations = const [],
    this.discoveredParentDates = const {},
    this.lastFeedback,
  });

  final List<String> userTrainList;
  final String? userTrainName;
  final String? userTrainModel;
  final TrainRouteInfo? routeInfo;
  final List<String> routeList;
  final List<int>? stopDayOffsets;
  final String? loadedRouteTrainModel;
  final String? loadedRouteTrainName;
  final String? loadedRouteDate;
  final bool hasSearchedTrains;
  final bool isTrainListLoading;
  final bool isRouteLoading;
  final List<RecommendationHint> lastRecommendations;
  final Map<String, String> discoveredParentDates;
  final TrainFeedbackMessage? lastFeedback;

  bool hasMatchingRoute(String journeyDateIso) {
    return isLoadedRouteMatchingSelection(
      userTrainModel: userTrainModel,
      userTrainName: userTrainName,
      journeyDate: journeyDateIso,
      routeList: routeList,
      loadedRouteTrainModel: loadedRouteTrainModel,
      loadedRouteTrainName: loadedRouteTrainName,
      loadedRouteDate: loadedRouteDate,
    );
  }

  TrainState copyWith({
    List<String>? userTrainList,
    String? Function()? userTrainName,
    String? Function()? userTrainModel,
    TrainRouteInfo? Function()? routeInfo,
    List<String>? routeList,
    List<int>? Function()? stopDayOffsets,
    String? Function()? loadedRouteTrainModel,
    String? Function()? loadedRouteTrainName,
    String? Function()? loadedRouteDate,
    bool? hasSearchedTrains,
    bool? isTrainListLoading,
    bool? isRouteLoading,
    List<RecommendationHint>? lastRecommendations,
    Map<String, String>? discoveredParentDates,
    TrainFeedbackMessage? Function()? lastFeedback,
  }) {
    return TrainState(
      userTrainList: userTrainList ?? this.userTrainList,
      userTrainName: userTrainName != null
          ? userTrainName()
          : this.userTrainName,
      userTrainModel: userTrainModel != null
          ? userTrainModel()
          : this.userTrainModel,
      routeInfo: routeInfo != null ? routeInfo() : this.routeInfo,
      routeList: routeList ?? this.routeList,
      stopDayOffsets: stopDayOffsets != null
          ? stopDayOffsets()
          : this.stopDayOffsets,
      loadedRouteTrainModel: loadedRouteTrainModel != null
          ? loadedRouteTrainModel()
          : this.loadedRouteTrainModel,
      loadedRouteTrainName: loadedRouteTrainName != null
          ? loadedRouteTrainName()
          : this.loadedRouteTrainName,
      loadedRouteDate: loadedRouteDate != null
          ? loadedRouteDate()
          : this.loadedRouteDate,
      hasSearchedTrains: hasSearchedTrains ?? this.hasSearchedTrains,
      isTrainListLoading: isTrainListLoading ?? this.isTrainListLoading,
      isRouteLoading: isRouteLoading ?? this.isRouteLoading,
      lastRecommendations: lastRecommendations ?? this.lastRecommendations,
      discoveredParentDates:
          discoveredParentDates ?? this.discoveredParentDates,
      lastFeedback: lastFeedback != null ? lastFeedback() : this.lastFeedback,
    );
  }
}

class TrainController extends Notifier<TrainState> {
  CancelToken? _trainListCancel;
  CancelToken? _routeCancel;
  int _trainListSeq = 0;
  int _routeSeq = 0;

  @override
  TrainState build() {
    ref.onDispose(() {
      _trainListCancel?.cancel('Disposed');
      _routeCancel?.cancel('Disposed');
    });

    // Strict sync: changing journey date or corridor clears stale discovered trains,
    // selected train, and loaded stop list so stale data can never be searched.
    ref.listen<JourneyState>(journeyControllerProvider, (prev, next) {
      if (prev == null) return;
      final dateChanged = prev.journeyDateIso != next.journeyDateIso;
      final corridorChanged =
          prev.originStation != next.originStation ||
          prev.destinationStation != next.destinationStation;
      if (dateChanged || corridorChanged) {
        _abortTrainList();
        _abortRoute();
        state = state.copyWith(
          userTrainList: const [],
          userTrainName: () => null,
          userTrainModel: () => null,
          routeInfo: () => null,
          routeList: const [],
          stopDayOffsets: () => null,
          loadedRouteTrainModel: () => null,
          loadedRouteTrainName: () => null,
          loadedRouteDate: () => null,
          hasSearchedTrains: false,
          isTrainListLoading: false,
          isRouteLoading: false,
          lastRecommendations: const [],
          lastFeedback: () => null,
        );
      }
    });

    // Abort in-flight Find Trains if credentials become incomplete.
    ref.listen(authControllerProvider, (_, next) {
      if (!next.isComplete &&
          (state.isTrainListLoading || _trainListCancel != null)) {
        clearDiscoveredTrains();
      }
    });

    return const TrainState();
  }

  void _abortTrainList() {
    _trainListSeq++;
    if (_trainListCancel != null && !_trainListCancel!.isCancelled) {
      _trainListCancel!.cancel('Superseded');
    }
    _trainListCancel = null;
  }

  void _abortRoute() {
    _routeSeq++;
    if (_routeCancel != null && !_routeCancel!.isCancelled) {
      _routeCancel!.cancel('Superseded');
    }
    _routeCancel = null;
  }

  void clearFeedback() {
    if (state.lastFeedback != null) {
      state = state.copyWith(lastFeedback: () => null);
    }
  }

  void clearDiscoveredTrains() {
    _abortTrainList();
    state = state.copyWith(
      userTrainList: const [],
      hasSearchedTrains: false,
      isTrainListLoading: false,
      lastRecommendations: const [],
    );
  }

  void clearLoadedRoute() {
    _abortRoute();
    state = state.copyWith(
      routeInfo: () => null,
      routeList: const [],
      stopDayOffsets: () => null,
      loadedRouteTrainModel: () => null,
      loadedRouteTrainName: () => null,
      loadedRouteDate: () => null,
      isRouteLoading: false,
    );
  }

  /// Selects a train from the discovered corridor train list (preserves corridor).
  void selectDiscoveredTrain(String trainName) {
    if (trainName == state.userTrainName) return;
    _abortRoute();
    state = state.copyWith(
      userTrainName: () => trainName,
      userTrainModel: () => extractTrainModelNumber(trainName),
      routeInfo: () => null,
      routeList: const [],
      stopDayOffsets: () => null,
      loadedRouteTrainModel: () => null,
      loadedRouteTrainName: () => null,
      loadedRouteDate: () => null,
      isRouteLoading: false,
      lastFeedback: () => null,
    );
  }

  /// Selects a train directly from the manual train picker (clears unrelated corridor).
  void selectManualTrain(String? trainName) {
    if (trainName == null) {
      _abortRoute();
      state = state.copyWith(
        userTrainName: () => null,
        userTrainModel: () => null,
        routeInfo: () => null,
        routeList: const [],
        stopDayOffsets: () => null,
        loadedRouteTrainModel: () => null,
        loadedRouteTrainName: () => null,
        loadedRouteDate: () => null,
        isRouteLoading: false,
      );
      return;
    }
    if (trainName == state.userTrainName) return;
    ref.read(journeyControllerProvider.notifier).clearCorridorStations();
    _abortTrainList();
    _abortRoute();
    state = state.copyWith(
      userTrainList: const [],
      hasSearchedTrains: false,
      isTrainListLoading: false,
      lastRecommendations: const [],
      userTrainName: () => trainName,
      userTrainModel: () => extractTrainModelNumber(trainName),
      routeInfo: () => null,
      routeList: const [],
      stopDayOffsets: () => null,
      loadedRouteTrainModel: () => null,
      loadedRouteTrainName: () => null,
      loadedRouteDate: () => null,
      isRouteLoading: false,
      lastFeedback: () => null,
    );
  }

  Future<void> findTrains() async {
    if (state.isTrainListLoading) return;
    final auth = ref.read(authControllerProvider);
    final journey = ref.read(journeyControllerProvider);

    if (!auth.isComplete) {
      state = state.copyWith(
        lastFeedback: () => const TrainFeedbackMessage(
          title: 'Credentials required',
          message: 'Set Token, SSDK, and UUDID in Session first.',
          isError: true,
        ),
      );
      return;
    }

    if (!journey.hasValidCorridor) {
      state = state.copyWith(
        lastFeedback: () => TrainFeedbackMessage(
          title: 'Invalid corridor',
          message: journey.hasSameStationError
              ? 'Origin and destination stations must be different.'
              : 'Select both origin and destination stations.',
          isError: false,
          isWarning: true,
        ),
      );
      return;
    }

    _abortTrainList();
    _abortRoute();
    final cancelToken = CancelToken();
    _trainListCancel = cancelToken;
    final seq = _trainListSeq;

    state = state.copyWith(
      userTrainList: const [],
      userTrainName: () => null,
      userTrainModel: () => null,
      routeInfo: () => null,
      routeList: const [],
      stopDayOffsets: () => null,
      loadedRouteTrainModel: () => null,
      loadedRouteTrainName: () => null,
      loadedRouteDate: () => null,
      hasSearchedTrains: false,
      isTrainListLoading: true,
      isRouteLoading: false,
      lastRecommendations: const [],
      lastFeedback: () => null,
    );

    final result = await ref
        .read(railwayRepositoryProvider)
        .fetchAvailableTrains(
          origin: journey.originStation!,
          destination: journey.destinationStation!,
          journeyDateIso: journey.journeyDateIso,
          auth: auth,
          cancelToken: cancelToken,
        );

    if (_trainListSeq != seq || cancelToken.isCancelled) return;

    switch (result) {
      case TrainListFetchCancelled():
        state = state.copyWith(isTrainListLoading: false);
      case TrainListFetchFailure(:final title, :final message):
        state = state.copyWith(
          isTrainListLoading: false,
          lastFeedback: () => TrainFeedbackMessage(
            title: title,
            message: message,
            isError: true,
          ),
        );
      case TrainListFetchSuccess(:final trainNames, :final parsed):
        final nextParentDates = Map<String, String>.from(
          state.discoveredParentDates,
        );
        for (final rec in parsed.allRecords) {
          final key =
              '${rec.trainModel}|${normalizeCity(journey.originStation!)}|${journey.journeyDateIso}';
          nextParentDates[key] = rec.parentDepartureDate;
        }
        state = state.copyWith(
          userTrainList: trainNames,
          hasSearchedTrains: true,
          isTrainListLoading: false,
          lastRecommendations: parsed.recommendations,
          discoveredParentDates: nextParentDates,
          lastFeedback: () => trainNames.isEmpty
              ? const TrainFeedbackMessage(
                  title: 'No train found',
                  message: 'No trains found on this corridor for this date.',
                  isError: false,
                  isWarning: true,
                )
              : TrainFeedbackMessage(
                  title: '${trainNames.length} train(s) found',
                  message: 'Pick a train below and tap Load Train Route.',
                  isError: false,
                ),
        );
    }
  }

  Future<void> loadTrainRoute() async {
    if (state.isRouteLoading) return;
    final auth = ref.read(authControllerProvider);
    final journey = ref.read(journeyControllerProvider);
    final model = state.userTrainModel;
    final name = state.userTrainName;

    if (!auth.isComplete) {
      state = state.copyWith(
        lastFeedback: () => const TrainFeedbackMessage(
          title: 'Credentials required',
          message: 'Set Token, SSDK, and UUDID in Session first.',
          isError: true,
        ),
      );
      return;
    }

    if (model == null || name == null) {
      state = state.copyWith(
        lastFeedback: () => const TrainFeedbackMessage(
          title: 'Select a train',
          message: 'Pick a train from Find Trains or Select Train first.',
          isError: false,
          isWarning: true,
        ),
      );
      return;
    }

    _abortRoute();
    final cancelToken = CancelToken();
    _routeCancel = cancelToken;
    final seq = _routeSeq;

    state = state.copyWith(
      isRouteLoading: true,
      routeInfo: () => null,
      routeList: const [],
      stopDayOffsets: () => null,
      loadedRouteTrainModel: () => null,
      loadedRouteTrainName: () => null,
      loadedRouteDate: () => null,
      lastFeedback: () => null,
    );

    final origin = journey.originStation;
    final discoveredKey = origin != null && origin.isNotEmpty
        ? '${model.trim()}|${normalizeCity(origin)}|${journey.journeyDateIso}'
        : '';
    final departureDateIso =
        (discoveredKey.isNotEmpty
            ? state.discoveredParentDates[discoveredKey]
            : null) ??
        journey.journeyDateIso;

    final result = await ref
        .read(railwayRepositoryProvider)
        .fetchTrainRoute(
          trainModel: model,
          departureDateIso: departureDateIso,
          cancelToken: cancelToken,
        );

    if (_routeSeq != seq || cancelToken.isCancelled) return;

    switch (result) {
      case TrainRouteFetchCancelled():
        state = state.copyWith(isRouteLoading: false);
      case TrainRouteFetchFailure(:final title, :final message):
        state = state.copyWith(
          isRouteLoading: false,
          lastFeedback: () => TrainFeedbackMessage(
            title: title,
            message: message,
            isError: true,
          ),
        );
      case TrainRouteFetchSuccess(:final routeInfo):
        final offsets = computeDayOffsets(
          routeInfo.stops
              .map(
                (s) => (
                  arrivalTime: s.arrivalTime,
                  departureTime: s.departureTime,
                ),
              )
              .toList(growable: false),
        );
        state = state.copyWith(
          isRouteLoading: false,
          routeInfo: () => routeInfo,
          routeList: routeInfo.cities,
          stopDayOffsets: () => offsets,
          loadedRouteTrainModel: () => model,
          loadedRouteTrainName: () => name,
          loadedRouteDate: () => journey.journeyDateIso,
          lastFeedback: () => TrainFeedbackMessage(
            title: 'Route loaded (${routeInfo.stops.length} stops)',
            message: 'Select starting and destination stops to find tickets.',
            isError: false,
          ),
        );
    }
  }
}

final trainControllerProvider = NotifierProvider<TrainController, TrainState>(
  TrainController.new,
);
