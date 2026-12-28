import 'package:flutter/foundation.dart';

@immutable
class SeatCounts {
  const SeatCounts({
    required this.online,
    required this.offline,
    this.isDivided = true,
  });

  final int online;
  final int offline;
  final bool isDivided;

  int get total => (online < 0 ? 0 : online) + (offline < 0 ? 0 : offline);

  Map<String, dynamic> toJson() => {
    'online': online,
    'offline': offline,
    'is_divided': isDivided,
  };

  factory SeatCounts.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return const SeatCounts(online: 0, offline: 0);
    }
    return SeatCounts(
      online: (json['online'] as num?)?.toInt() ?? 0,
      offline: (json['offline'] as num?)?.toInt() ?? 0,
      isDivided: json['is_divided'] as bool? ?? true,
    );
  }
}

@immutable
class SeatType {
  const SeatType({
    required this.type,
    required this.fare,
    required this.vatAmount,
    required this.seatCounts,
    this.tripId,
    this.tripRouteId,
  });

  final String type;
  final String fare;
  final double vatAmount;
  final SeatCounts seatCounts;
  final int? tripId;
  final int? tripRouteId;

  int get totalSeats => seatCounts.total;
  bool get hasSeats => totalSeats > 0;
  double get totalFare => (double.tryParse(fare) ?? 0) + vatAmount;

  Map<String, dynamic> toJson() => {
    'type': type,
    'fare': fare,
    'vat_amount': vatAmount,
    'trip_id': tripId,
    'trip_route_id': tripRouteId,
    'seat_counts': seatCounts.toJson(),
  };

  factory SeatType.fromJson(Map<String, dynamic> json) {
    return SeatType(
      type: json['type'].toString(),
      fare: (json['fare'] ?? '0').toString(),
      vatAmount: (json['vat_amount'] as num?)?.toDouble() ?? 0,
      tripId: (json['trip_id'] as num?)?.toInt(),
      tripRouteId: (json['trip_route_id'] as num?)?.toInt(),
      seatCounts: SeatCounts.fromJson(
        json['seat_counts'] as Map<String, dynamic>?,
      ),
    );
  }
}
