import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path/path.dart' as p;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite/sqflite.dart';

import '../../../../core/storage/preferences_provider.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../../domain/entities/cached_segment.dart';
import '../../domain/entities/seat_type.dart';

const int kCacheTtlMs = 10 * 60 * 1000; // 10 minutes
const int kRecommendForceRefreshMs = 5 * 60 * 1000; // 5 minutes
const String _kSqliteDbName = 'railway_matrix_cache.db';
const String _kPrefsCacheKey = 'railwaymatrix_seat_cache_v1';

class SeatCacheDatabase {
  SeatCacheDatabase({required this._prefs});

  final SharedPreferences _prefs;
  Database? _db;
  bool _sqliteUnavailable = false;

  bool get _supportsSqflite =>
      !kIsWeb && (Platform.isAndroid || Platform.isIOS || Platform.isMacOS);

  String _makeKey(
    String trainModel,
    String parentDepartureDate,
    String fromCity,
    String toCity,
  ) =>
      '${trainModel.trim()}|${parentDepartureDate.trim()}|${normalizeCity(fromCity)}|${normalizeCity(toCity)}';

  Future<Database?> _getDb() async {
    if (!_supportsSqflite || _sqliteUnavailable) return null;
    if (_db != null && _db!.isOpen) return _db;
    try {
      final dbDir = await getDatabasesPath();
      final dbPath = p.join(dbDir, _kSqliteDbName);
      final db = await openDatabase(
        dbPath,
        version: 1,
        onCreate: (db, version) async {
          await db.execute('''
            CREATE TABLE IF NOT EXISTS seat_cache (
              train_model TEXT NOT NULL,
              parent_departure_date TEXT NOT NULL,
              from_city TEXT NOT NULL,
              to_city TEXT NOT NULL,
              boarding_date TEXT NOT NULL,
              trip_number TEXT NOT NULL,
              departure_date_time TEXT,
              arrival_date_time TEXT,
              travel_time TEXT,
              seats_json TEXT NOT NULL,
              fetched_at INTEGER NOT NULL,
              PRIMARY KEY (train_model, parent_departure_date, from_city, to_city)
            )
          ''');
        },
      );
      final cutoff = DateTime.now().millisecondsSinceEpoch - kCacheTtlMs;
      await db.delete(
        'seat_cache',
        where: 'fetched_at < ?',
        whereArgs: [cutoff],
      );
      _db = db;
      return db;
    } catch (_) {
      _sqliteUnavailable = true;
      return null;
    }
  }

  Map<String, CachedSegmentRecord> _readPrefsMap() {
    final raw = _prefs.getString(_kPrefsCacheKey);
    if (raw == null || raw.isEmpty) return {};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map<String, dynamic>) return {};
      final result = <String, CachedSegmentRecord>{};
      for (final entry in decoded.entries) {
        if (entry.value is Map<String, dynamic>) {
          result[entry.key] = CachedSegmentRecord.fromJson(
            entry.value as Map<String, dynamic>,
          );
        }
      }
      return result;
    } catch (_) {
      return {};
    }
  }

  Future<void> _writePrefsMap(Map<String, CachedSegmentRecord> map) async {
    final serialized = <String, dynamic>{
      for (final entry in map.entries) entry.key: entry.value.toJson(),
    };
    await _prefs.setString(_kPrefsCacheKey, jsonEncode(serialized));
  }

  Future<CachedSegmentRecord?> getSegment(
    String trainModel,
    String parentDepartureDate,
    String fromCity,
    String toCity, {
    int? nowMs,
  }) async {
    final now = nowMs ?? DateTime.now().millisecondsSinceEpoch;
    final cutoff = now - kCacheTtlMs;
    final normFrom = normalizeCity(fromCity);
    final normTo = normalizeCity(toCity);

    final db = await _getDb();
    if (db != null) {
      try {
        final rows = await db.query(
          'seat_cache',
          where: 'train_model = ? AND parent_departure_date = ? AND from_city = ? AND to_city = ? AND fetched_at >= ?',
          whereArgs: [
            trainModel.trim(),
            parentDepartureDate.trim(),
            normFrom,
            normTo,
            cutoff,
          ],
          limit: 1,
        );
        if (rows.isEmpty) return null;
        final row = rows.first;
        final seatsRaw = jsonDecode(row['seats_json'].toString());
        final seats = seatsRaw is List
            ? seatsRaw
                  .whereType<Map<String, dynamic>>()
                  .map(SeatType.fromJson)
                  .toList(growable: false)
            : const <SeatType>[];
        return CachedSegmentRecord(
          trainModel: row['train_model'].toString(),
          parentDepartureDate: row['parent_departure_date'].toString(),
          fromCity: row['from_city'].toString(),
          toCity: row['to_city'].toString(),
          boardingDate: row['boarding_date'].toString(),
          tripNumber: row['trip_number'].toString(),
          departureDateTime: row['departure_date_time']?.toString(),
          arrivalDateTime: row['arrival_date_time']?.toString(),
          travelTime: row['travel_time']?.toString(),
          seats: seats,
          fetchedAt: (row['fetched_at'] as num).toInt(),
        );
      } catch (_) {
        return null;
      }
    }

    final map = _readPrefsMap();
    final key = _makeKey(trainModel, parentDepartureDate, normFrom, normTo);
    final record = map[key];
    if (record == null || record.fetchedAt < cutoff) return null;
    return record;
  }

  Future<void> upsertSegments(
    List<CachedSegmentRecord> records, {
    int? nowMs,
  }) async {
    if (records.isEmpty) return;
    final now = nowMs ?? DateTime.now().millisecondsSinceEpoch;
    final cutoff = now - kCacheTtlMs;

    final db = await _getDb();
    if (db != null) {
      try {
        final batch = db.batch();
        batch.delete(
          'seat_cache',
          where: 'fetched_at < ?',
          whereArgs: [cutoff],
        );
        for (final r in records) {
          batch.insert('seat_cache', {
            'train_model': r.trainModel.trim(),
            'parent_departure_date': r.parentDepartureDate.trim(),
            'from_city': normalizeCity(r.fromCity),
            'to_city': normalizeCity(r.toCity),
            'boarding_date': r.boardingDate.trim(),
            'trip_number': r.tripNumber,
            'departure_date_time': r.departureDateTime,
            'arrival_date_time': r.arrivalDateTime,
            'travel_time': r.travelTime,
            'seats_json': jsonEncode(
              r.seats.map((s) => s.toJson()).toList(growable: false),
            ),
            'fetched_at': r.fetchedAt,
          }, conflictAlgorithm: ConflictAlgorithm.replace);
        }
        await batch.commit(noResult: true);
        return;
      } catch (_) {
        // Fall through to SharedPreferences fallback.
      }
    }

    final existing = _readPrefsMap();
    final pruned = <String, CachedSegmentRecord>{
      for (final entry in existing.entries)
        if (entry.value.fetchedAt >= cutoff) entry.key: entry.value,
    };
    for (final r in records) {
      final key = _makeKey(
        r.trainModel,
        r.parentDepartureDate,
        r.fromCity,
        r.toCity,
      );
      pruned[key] = CachedSegmentRecord(
        trainModel: r.trainModel.trim(),
        parentDepartureDate: r.parentDepartureDate.trim(),
        fromCity: normalizeCity(r.fromCity),
        toCity: normalizeCity(r.toCity),
        boardingDate: r.boardingDate.trim(),
        tripNumber: r.tripNumber,
        departureDateTime: r.departureDateTime,
        arrivalDateTime: r.arrivalDateTime,
        travelTime: r.travelTime,
        seats: r.seats,
        fetchedAt: r.fetchedAt,
      );
    }
    await _writePrefsMap(pruned);
  }

  Future<void> clearAll() async {
    final db = await _getDb();
    if (db != null) {
      try {
        await db.delete('seat_cache');
      } catch (_) {
        // Ignore SQLite clear error.
      }
    }
    await _prefs.remove(_kPrefsCacheKey);
  }

  /// Parses all trains in a `search-trips-v2` JSON payload, caches every train
  /// under its exact `(trainModel, parentDepartureDate, fromCity, toCity)` key,
  /// and rejects malformed/soft-error HTTP 200 responses without caching `0`.
  Future<ParsedTripsPayloadResult> parseAndCacheTripsPayload({
    required Object? json,
    required String queriedFrom,
    required String queriedTo,
    required String queriedBoardingIso,
    ExpectedTrainTarget? expectedTarget,
    int? nowMs,
  }) async {
    final now = nowMs ?? DateTime.now().millisecondsSinceEpoch;
    if (json is! Map<String, dynamic>) {
      return const ParsedTripsPayloadResult(
        targetRecord: null,
        recommendations: [],
        allRecords: [],
      );
    }
    final data = json['data'];
    if (data is! Map<String, dynamic> || data['trains'] is! List) {
      return const ParsedTripsPayloadResult(
        targetRecord: null,
        recommendations: [],
        allRecords: [],
      );
    }

    final rawTrains = data['trains'] as List<dynamic>;
    final rawRecs = data['recommendations'] is List
        ? data['recommendations'] as List<dynamic>
        : const <dynamic>[];

    final recommendations = <RecommendationHint>[];
    for (final item in rawRecs) {
      if (item is Map<String, dynamic>) {
        final origin = item['origin']?.toString().trim() ?? '';
        final dest = item['destination']?.toString().trim() ?? '';
        if (origin.isNotEmpty && dest.isNotEmpty) {
          recommendations.add(
            RecommendationHint(origin: origin, destination: dest),
          );
        }
      }
    }

    final normFrom = normalizeCity(queriedFrom);
    final normTo = normalizeCity(queriedTo);
    final allRecords = <CachedSegmentRecord>[];

    for (final rawTrain in rawTrains) {
      if (rawTrain is! Map<String, dynamic>) continue;
      final tripNumber = (rawTrain['trip_number'] ?? '').toString().trim();
      final rawModel = rawTrain['train_model']?.toString().trim();
      final trainModel = (rawModel != null && rawModel.isNotEmpty)
          ? rawModel
          : extractTrainModelNumber(tripNumber);
      if (trainModel == null || trainModel.isEmpty) continue;

      final parentRoute = rawTrain['parent_route'] as Map<String, dynamic>?;
      final parentDepartureDate =
          (parentRoute?['departure_date']?.toString().trim().isNotEmpty == true
                  ? parentRoute!['departure_date'].toString()
                  : rawTrain['departure_full_date']
                            ?.toString()
                            .trim()
                            .isNotEmpty ==
                        true
                  ? rawTrain['departure_full_date'].toString()
                  : queriedBoardingIso)
              .trim();

      final boardingDate =
          (rawTrain['departure_full_date']?.toString().trim().isNotEmpty == true
                  ? rawTrain['departure_full_date'].toString()
                  : queriedBoardingIso)
              .trim();

      final rawSeats = rawTrain['seat_types'] is List
          ? rawTrain['seat_types'] as List<dynamic>
          : const <dynamic>[];
      final seats = rawSeats
          .whereType<Map<String, dynamic>>()
          .where((s) => s['type'] != null)
          .map(SeatType.fromJson)
          .toList(growable: false);

      allRecords.add(
        CachedSegmentRecord(
          trainModel: trainModel,
          parentDepartureDate: parentDepartureDate,
          fromCity: normFrom,
          toCity: normTo,
          boardingDate: boardingDate,
          tripNumber: tripNumber,
          departureDateTime: rawTrain['departure_date_time']?.toString(),
          arrivalDateTime: rawTrain['arrival_date_time']?.toString(),
          travelTime: rawTrain['travel_time']?.toString(),
          seats: seats,
          fetchedAt: now,
        ),
      );
    }

    CachedSegmentRecord? targetRecord;
    if (expectedTarget != null) {
      for (final rec in allRecords) {
        if (rec.trainModel == expectedTarget.trainModel.trim() &&
            rec.parentDepartureDate ==
                expectedTarget.parentDepartureDate.trim()) {
          targetRecord = rec;
          break;
        }
      }
      if (targetRecord == null) {
        targetRecord = CachedSegmentRecord(
          trainModel: expectedTarget.trainModel.trim(),
          parentDepartureDate: expectedTarget.parentDepartureDate.trim(),
          fromCity: normFrom,
          toCity: normTo,
          boardingDate: queriedBoardingIso,
          tripNumber: expectedTarget.tripNumber,
          seats: const [],
          fetchedAt: now,
        );
        allRecords.add(targetRecord);
      }
    }

    await upsertSegments(allRecords, nowMs: now);
    return ParsedTripsPayloadResult(
      targetRecord: targetRecord,
      recommendations: recommendations,
      allRecords: allRecords,
    );
  }
}

final seatCacheDatabaseProvider = Provider<SeatCacheDatabase>((ref) {
  return SeatCacheDatabase(prefs: ref.watch(sharedPreferencesProvider));
});
