import 'package:flutter/foundation.dart';

@immutable
class TrainStopInfo {
  const TrainStopInfo({
    required this.city,
    this.arrivalTime,
    this.departureTime,
    this.halt,
    this.duration,
  });

  final String city;
  final String? arrivalTime;
  final String? departureTime;
  final String? halt;
  final String? duration;

  factory TrainStopInfo.fromJson(Map<String, dynamic> json) {
    return TrainStopInfo(
      city: (json['city'] ?? '').toString(),
      arrivalTime: json['arrival_time']?.toString(),
      departureTime: json['departure_time']?.toString(),
      halt: json['halt']?.toString(),
      duration: json['duration']?.toString(),
    );
  }
}

@immutable
class TrainRouteInfo {
  const TrainRouteInfo({
    required this.trainName,
    required this.days,
    required this.stops,
    this.totalDuration,
  });

  final String trainName;
  final List<String> days;
  final List<TrainStopInfo> stops;
  final String? totalDuration;

  List<String> get cities => stops.map((s) => s.city).toList(growable: false);

  List<String> get offDays {
    const allDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    final activeLower = days.map((d) => d.trim().toLowerCase()).toSet();
    return allDays
        .where((d) => !activeLower.contains(d.toLowerCase()))
        .toList(growable: false);
  }

  factory TrainRouteInfo.fromJson(Map<String, dynamic> json) {
    final rawDays = json['days'] as List<dynamic>? ?? const [];
    final rawRoutes = json['routes'] as List<dynamic>? ?? const [];
    return TrainRouteInfo(
      trainName: (json['train_name'] ?? '').toString(),
      days: rawDays.map((e) => e.toString()).toList(growable: false),
      stops: rawRoutes
          .whereType<Map<String, dynamic>>()
          .map(TrainStopInfo.fromJson)
          .toList(growable: false),
      totalDuration: json['total_duration']?.toString(),
    );
  }
}
