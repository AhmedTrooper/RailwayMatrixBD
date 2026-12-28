import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/storage/preferences_provider.dart';
import '../domain/auth_credentials.dart';

const String _kTokenKey = 'railwaymatrix_auth_token';
const String _kSsdkKey = 'railwaymatrix_auth_ssdk';
const String _kUudidKey = 'railwaymatrix_auth_uudid';

/// Persists short-lived eTicket session headers in private app storage
/// (`SharedPreferences` on Android / `NSUserDefaults` on iOS / local config on Linux).
class AuthRepository {
  const AuthRepository({required this._prefs});

  final SharedPreferences _prefs;

  AuthCredentials load() {
    return AuthCredentials(
      token: _prefs.getString(_kTokenKey),
      ssdk: _prefs.getString(_kSsdkKey),
      uudid: _prefs.getString(_kUudidKey) ?? '',
    );
  }

  Future<void> save(AuthCredentials credentials) async {
    if (credentials.hasToken) {
      await _prefs.setString(_kTokenKey, credentials.token!);
    } else {
      await _prefs.remove(_kTokenKey);
    }
    if (credentials.hasSsdk) {
      await _prefs.setString(_kSsdkKey, credentials.ssdk!);
    } else {
      await _prefs.remove(_kSsdkKey);
    }
    if (credentials.hasUudid) {
      await _prefs.setString(_kUudidKey, credentials.uudid);
    } else {
      await _prefs.remove(_kUudidKey);
    }
  }

  Future<void> clear() async {
    await _prefs.remove(_kTokenKey);
    await _prefs.remove(_kSsdkKey);
    await _prefs.remove(_kUudidKey);
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(prefs: ref.watch(sharedPreferencesProvider));
});

/// Preloaded at bootstrap in `main.dart` so credentials are synchronously ready on frame 1.
final initialAuthCredentialsProvider = Provider<AuthCredentials>((ref) {
  return const AuthCredentials();
});
