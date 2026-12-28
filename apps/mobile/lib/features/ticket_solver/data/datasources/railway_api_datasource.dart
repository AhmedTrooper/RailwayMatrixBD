import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/constants/api_constants.dart';
import '../../../../core/network/auth_headers.dart';
import '../../../../core/network/dio_provider.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/domain/auth_credentials.dart';

class RailwayApiDatasource {
  const RailwayApiDatasource({required this._dio});

  final Dio _dio;

  Future<Response<dynamic>> searchTrips({
    required String fromCity,
    required String toCity,
    required String boardingIsoDate,
    required AuthCredentials auth,
    CancelToken? cancelToken,
  }) {
    final railwayDate = isoToRailwayDate(boardingIsoDate);
    return _dio.get<dynamic>(
      ApiConstants.searchTripsPath,
      queryParameters: {
        'from_city': fromCity,
        'to_city': toCity,
        'date_of_journey': railwayDate,
        'seat_class': 'SHULOV',
      },
      options: Options(
        headers: railwayAuthHeaders(
          token: auth.token,
          ssdk: auth.ssdk,
          uudid: auth.uudid,
        ),
      ),
      cancelToken: cancelToken,
    );
  }

  Future<Response<dynamic>> fetchTrainRoute({
    required String trainModel,
    required String departureDateIso,
    CancelToken? cancelToken,
  }) {
    return _dio.post<dynamic>(
      ApiConstants.trainRoutesPath,
      data: {'model': trainModel, 'departure_date_time': departureDateIso},
      options: Options(headers: const {'Content-Type': 'application/json'}),
      cancelToken: cancelToken,
    );
  }
}

final railwayApiDatasourceProvider = Provider<RailwayApiDatasource>((ref) {
  return RailwayApiDatasource(dio: ref.watch(dioProvider));
});
