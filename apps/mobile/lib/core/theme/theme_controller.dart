import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../storage/preferences_provider.dart';
import 'app_themes.dart';

const String _kThemeStorageKey = 'railwaymatrix_theme';

class ThemeController extends Notifier<AppThemeId> {
  @override
  AppThemeId build() {
    final prefs = ref.watch(sharedPreferencesProvider);
    return AppThemeId.fromStorageKey(prefs.getString(_kThemeStorageKey));
  }

  void setTheme(AppThemeId id) {
    if (state == id) return;
    state = id;
    unawaited(
      ref
          .read(sharedPreferencesProvider)
          .setString(_kThemeStorageKey, id.storageKey),
    );
  }
}

final themeControllerProvider = NotifierProvider<ThemeController, AppThemeId>(
  ThemeController.new,
);

final activeThemeSpecProvider = Provider<AppThemeSpec>((ref) {
  final id = ref.watch(themeControllerProvider);
  return getThemeSpec(id);
});

final appThemeDataProvider = Provider<ThemeData>((ref) {
  final spec = ref.watch(activeThemeSpecProvider);
  return buildAppThemeData(spec);
});
