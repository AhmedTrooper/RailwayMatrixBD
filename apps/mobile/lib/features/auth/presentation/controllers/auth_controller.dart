import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/auth_headers.dart';
import '../../data/auth_repository.dart';
import '../../domain/auth_credentials.dart';

class AuthController extends Notifier<AuthCredentials> {
  @override
  AuthCredentials build() {
    return ref.watch(initialAuthCredentialsProvider);
  }

  void setToken(String raw) {
    final normalized = normalizeAuthToken(raw);
    final next = state.copyWith(
      token: () => normalized.isEmpty ? null : normalized,
    );
    state = next;
    unawaited(ref.read(authRepositoryProvider).save(next));
  }

  void setSsdk(String raw) {
    final cleaned = stripQuotesAndTrim(raw);
    final next = state.copyWith(ssdk: () => cleaned.isEmpty ? null : cleaned);
    state = next;
    unawaited(ref.read(authRepositoryProvider).save(next));
  }

  void setUudid(String raw) {
    final cleaned = stripQuotesAndTrim(raw);
    final next = state.copyWith(uudid: cleaned);
    state = next;
    unawaited(ref.read(authRepositoryProvider).save(next));
  }

  Future<void> clearAll() async {
    state = const AuthCredentials();
    await ref.read(authRepositoryProvider).clear();
  }
}

final authControllerProvider =
    NotifierProvider<AuthController, AuthCredentials>(AuthController.new);
