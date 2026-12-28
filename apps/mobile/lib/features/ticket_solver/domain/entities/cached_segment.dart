import 'package:flutter/foundation.dart';

import 'seat_type.dart';

@immutable
class RecommendationHint {
  const RecommendationHint({required this.origin, required this.destination});

  final String origin;
  final String destination;
}

@immutable
class ExpectedTrainTarget {
  const ExpectedTrainTarget({
    required this.trainModel,
    required this.tripNumber,
    required this.parentDepartureDate,
  });

  final String trainModel;
  final String tripNumber;
  final String parentDepartureDate;
}

@immutable
class CachedSegmentRecord {
  const CachedSegmentRecord({
    required this.trainModel,
    required this.parentDepartureDate,
    required this.fromCity,
    required this.toCity,
    required this.boardingDate,
    required this.tripNumber,
    required this.seats,
    required this.fetchedAt,
    this.departureDateTime,
    this.arrivalDateTime,
    this.travelTime,
  });

  final String trainModel;
  final String parentDepartureDate;
  final String fromCity;
  final String toCity;
  final String boardingDate;
  final String tripNumber;
  final String? departureDateTime;
  final String? arrivalDateTime;
  final String? travelTime;
  final List<SeatType> seats;
  final int fetchedAt;

  Map<String, dynamic> toJson() => {
    'trainModel': trainModel,
    'parentDepartureDate': parentDepartureDate,
    'fromCity': fromCity,
    'toCity': toCity,
    'boardingDate': boardingDate,
    'tripNumber': tripNumber,
    'departureDateTime': departureDateTime,
    'arrivalDateTime': arrivalDateTime,
    'travelTime': travelTime,
    'seats': seats.map((s) => s.toJson()).toList(growable: false),
    'fetchedAt': fetchedAt,
  };

  factory CachedSegmentRecord.fromJson(Map<String, dynamic> json) {
    final rawSeats = json['seats'] as List<dynamic>? ?? const [];
    return CachedSegmentRecord(
      trainModel: json['trainModel'].toString(),
      parentDepartureDate: json['parentDepartureDate'].toString(),
      fromCity: json['fromCity'].toString(),
      toCity: json['toCity'].toString(),
      boardingDate: json['boardingDate'].toString(),
      tripNumber: json['tripNumber'].toString(),
      departureDateTime: json['departureDateTime']?.toString(),
      arrivalDateTime: json['arrivalDateTime']?.toString(),
      travelTime: json['travelTime']?.toString(),
      seats: rawSeats
          .whereType<Map<String, dynamic>>()
          .map(SeatType.fromJson)
          .toList(growable: false),
      fetchedAt: (json['fetchedAt'] as num).toInt(),
    );
  }
}

@immutable
class ParsedTripsPayloadResult {
  const ParsedTripsPayloadResult({
    required this.targetRecord,
    required this.recommendations,
    required this.allRecords,
  });

  final CachedSegmentRecord? targetRecord;
  final List<RecommendationHint> recommendations;
  final List<CachedSegmentRecord> allRecords;
}
