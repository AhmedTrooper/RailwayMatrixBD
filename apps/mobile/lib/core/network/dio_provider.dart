import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../constants/api_constants.dart';

final dioProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      baseUrl: ApiConstants.baseUrl,
      connectTimeout: const Duration(seconds: 20),
      receiveTimeout: const Duration(seconds: 25),
      sendTimeout: const Duration(seconds: 20),
      validateStatus: (_) => true,
    ),
  );

  if (kDebugMode) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onResponse: (response, handler) {
          debugPrint(
            '[RailwayAPI] ${response.requestOptions.method} '
            '${response.statusCode} ${response.requestOptions.uri}',
          );
          handler.next(response);
        },
        onError: (err, handler) {
          if (err.type != DioExceptionType.cancel) {
            debugPrint(
              '[RailwayAPI] ERROR ${err.requestOptions.method} '
              '${err.requestOptions.uri}: ${err.message}',
            );
          }
          handler.next(err);
        },
      ),
    );
  }

  return dio;
});
