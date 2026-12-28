import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/utils/journey_dates.dart';

@immutable
class JourneyState {
  const JourneyState({
    required this.journeyDateIso,
    this.originStation,
    this.destinationStation,
  });

  final String? originStation;
  final String? destinationStation;
  final String journeyDateIso;

  String get formattedRailwayDate => isoToRailwayDate(journeyDateIso);

  bool get hasSameStationError =>
      originStation != null &&
      destinationStation != null &&
      originStation == destinationStation;

  bool get hasValidCorridor =>
      originStation != null &&
      originStation!.isNotEmpty &&
      destinationStation != null &&
      destinationStation!.isNotEmpty &&
      originStation != destinationStation;

  JourneyState copyWith({
    String? Function()? originStation,
    String? Function()? destinationStation,
    String? journeyDateIso,
  }) {
    return JourneyState(
      originStation: originStation != null
          ? originStation()
          : this.originStation,
      destinationStation: destinationStation != null
          ? destinationStation()
          : this.destinationStation,
      journeyDateIso: journeyDateIso ?? this.journeyDateIso,
    );
  }
}

class JourneyController extends Notifier<JourneyState> {
  @override
  JourneyState build() {
    return JourneyState(journeyDateIso: dhakaTodayIso());
  }

  void setOriginStation(String? station) {
    if (station == state.originStation) return;
    state = state.copyWith(originStation: () => station);
  }

  void setDestinationStation(String? station) {
    if (station == state.destinationStation) return;
    state = state.copyWith(destinationStation: () => station);
  }

  void swapStations() {
    state = state.copyWith(
      originStation: () => state.destinationStation,
      destinationStation: () => state.originStation,
    );
  }

  void setJourneyDate(DateTime date) {
    final nextIso = formatIsoDate(date);
    if (nextIso == state.journeyDateIso) return;
    state = state.copyWith(journeyDateIso: nextIso);
  }

  void clearCorridorStations() {
    if (state.originStation == null && state.destinationStation == null) return;
    state = state.copyWith(
      originStation: () => null,
      destinationStation: () => null,
    );
  }
}

final journeyControllerProvider =
    NotifierProvider<JourneyController, JourneyState>(JourneyController.new);
