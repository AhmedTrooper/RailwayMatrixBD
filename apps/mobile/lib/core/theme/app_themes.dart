import 'package:flutter/material.dart';

import 'app_theme_palette.dart';

enum AppThemeId {
  catppuccin('catppuccin', 'Catppuccin Mocha', 'Soft Pastel Dark'),
  nord('nord', 'Nord', 'Arctic Polar Night'),
  oneDark('one-dark', 'Zed One Dark', 'Balanced Slate Dark'),
  dracula('dracula', 'Dracula', 'Classic Dark Violet'),
  tokyoNight('tokyo-night', 'Tokyo Night', 'Twilight Storm Indigo'),
  gruvbox('gruvbox', 'Gruvbox Dark', 'Warm Low-Blue Sepia');

  const AppThemeId(this.storageKey, this.label, this.subtitle);

  final String storageKey;
  final String label;
  final String subtitle;

  static AppThemeId fromStorageKey(String? raw) {
    for (final value in AppThemeId.values) {
      if (value.storageKey == raw) return value;
    }
    return AppThemeId.catppuccin;
  }
}

class AppThemeSpec {
  const AppThemeSpec({
    required this.id,
    required this.swatches,
    required this.palette,
  });

  final AppThemeId id;
  final List<Color> swatches;
  final AppThemePalette palette;
}

const List<AppThemeSpec> kAppThemeSpecs = [
  AppThemeSpec(
    id: AppThemeId.catppuccin,
    swatches: [
      Color(0xFF1E1E2E),
      Color(0xFF89B4FA),
      Color(0xFFA6E3A1),
      Color(0xFFF9E2AF),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF1E1E2E),
      chrome: Color(0xFF181825),
      surface: Color(0xFF262638),
      popover: Color(0xFF242436),
      raised: Color(0xFF313244),
      hover: Color(0xFF3E4056),
      active: Color(0xFF364463),
      border: Color(0xFF3B3D52),
      borderStrong: Color(0xFF4D5069),
      inputBorder: Color(0xFF45475A),
      ink: Color(0xFFCDD6F4),
      muted: Color(0xFFBAC2DE),
      subtle: Color(0xFF9399B2),
      teal: Color(0xFF94E2D5),
      frost: Color(0xFF89B4FA),
      ice: Color(0xFFB4BEFE),
      ocean: Color(0xFF5B7EC9),
      red: Color(0xFFF38BA8),
      orange: Color(0xFFFAB387),
      yellow: Color(0xFFF9E2AF),
      green: Color(0xFFA6E3A1),
      purple: Color(0xFFCBA6F7),
      btnTop: Color(0xFF6A8FD6),
      btnBottom: Color(0xFF577AC2),
      btnInk: Color(0xFFF5F7FF),
      graphPill0: Color(0xFF222C47),
      graphPill1: Color(0xFF1D3336),
      graphPill2: Color(0xFF203326),
      graphPill3: Color(0xFF383123),
    ),
  ),
  AppThemeSpec(
    id: AppThemeId.nord,
    swatches: [
      Color(0xFF2E3440),
      Color(0xFF88C0D0),
      Color(0xFFA3BE8C),
      Color(0xFFEBCB8B),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF2E3440),
      chrome: Color(0xFF272C36),
      surface: Color(0xFF343B49),
      popover: Color(0xFF323947),
      raised: Color(0xFF3B4252),
      hover: Color(0xFF434C5E),
      active: Color(0xFF3F5268),
      border: Color(0xFF434C5E),
      borderStrong: Color(0xFF4C566A),
      inputBorder: Color(0xFF4B566B),
      ink: Color(0xFFECEFF4),
      muted: Color(0xFFD8DEE9),
      subtle: Color(0xFF97A5BC),
      teal: Color(0xFF8FBCBB),
      frost: Color(0xFF88C0D0),
      ice: Color(0xFF81A1C1),
      ocean: Color(0xFF5E81AC),
      red: Color(0xFFBF616A),
      orange: Color(0xFFD08770),
      yellow: Color(0xFFEBCB8B),
      green: Color(0xFFA3BE8C),
      purple: Color(0xFFB48EAD),
      btnTop: Color(0xFF688CB8),
      btnBottom: Color(0xFF5E81AC),
      btnInk: Color(0xFFECEFF4),
      graphPill0: Color(0xFF283546),
      graphPill1: Color(0xFF273B43),
      graphPill2: Color(0xFF2D3A2C),
      graphPill3: Color(0xFF3E3729),
    ),
  ),
  AppThemeSpec(
    id: AppThemeId.oneDark,
    swatches: [
      Color(0xFF282C34),
      Color(0xFF61AFEF),
      Color(0xFF98C379),
      Color(0xFFE5C07B),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF282C34),
      chrome: Color(0xFF21252B),
      surface: Color(0xFF2F343F),
      popover: Color(0xFF2C313C),
      raised: Color(0xFF353B47),
      hover: Color(0xFF3E4452),
      active: Color(0xFF34475E),
      border: Color(0xFF3E4452),
      borderStrong: Color(0xFF4E5666),
      inputBorder: Color(0xFF484F5E),
      ink: Color(0xFFEBEEF5),
      muted: Color(0xFFCFD6E2),
      subtle: Color(0xFF8F99AD),
      teal: Color(0xFF56B6C2),
      frost: Color(0xFF61AFEF),
      ice: Color(0xFF74ADE8),
      ocean: Color(0xFF4B83C3),
      red: Color(0xFFE06C75),
      orange: Color(0xFFD19A66),
      yellow: Color(0xFFE5C07B),
      green: Color(0xFF98C379),
      purple: Color(0xFFC678DD),
      btnTop: Color(0xFF5590D1),
      btnBottom: Color(0xFF467BB8),
      btnInk: Color(0xFFF4F7FC),
      graphPill0: Color(0xFF233347),
      graphPill1: Color(0xFF1E363A),
      graphPill2: Color(0xFF293826),
      graphPill3: Color(0xFF3B3222),
    ),
  ),
  AppThemeSpec(
    id: AppThemeId.dracula,
    swatches: [
      Color(0xFF282A36),
      Color(0xFFBD93F9),
      Color(0xFF50FA7B),
      Color(0xFFF1FA8C),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF282A36),
      chrome: Color(0xFF21222C),
      surface: Color(0xFF2F3241),
      popover: Color(0xFF2C2F3D),
      raised: Color(0xFF383B4E),
      hover: Color(0xFF44475A),
      active: Color(0xFF4B3E6A),
      border: Color(0xFF44475A),
      borderStrong: Color(0xFF565A73),
      inputBorder: Color(0xFF50546B),
      ink: Color(0xFFF8F8F2),
      muted: Color(0xFFE2E4F0),
      subtle: Color(0xFFA3ADD0),
      teal: Color(0xFF8BE9FD),
      frost: Color(0xFFBD93F9),
      ice: Color(0xFF9E86F7),
      ocean: Color(0xFF7C5CD6),
      red: Color(0xFFFF6E6E),
      orange: Color(0xFFFFB86C),
      yellow: Color(0xFFF1FA8C),
      green: Color(0xFF50FA7B),
      purple: Color(0xFFFF79C6),
      btnTop: Color(0xFF8B6CE0),
      btnBottom: Color(0xFF7454CC),
      btnInk: Color(0xFFF8F8F2),
      graphPill0: Color(0xFF32284A),
      graphPill1: Color(0xFF213842),
      graphPill2: Color(0xFF1E3A29),
      graphPill3: Color(0xFF3C3B22),
    ),
  ),
  AppThemeSpec(
    id: AppThemeId.tokyoNight,
    swatches: [
      Color(0xFF24283B),
      Color(0xFF7AA2F7),
      Color(0xFF9ECE6A),
      Color(0xFFE0AF68),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF24283B),
      chrome: Color(0xFF1F2335),
      surface: Color(0xFF2B3047),
      popover: Color(0xFF292E44),
      raised: Color(0xFF333954),
      hover: Color(0xFF3D4566),
      active: Color(0xFF33456B),
      border: Color(0xFF3B4261),
      borderStrong: Color(0xFF4F587F),
      inputBorder: Color(0xFF464E70),
      ink: Color(0xFFE1E7FF),
      muted: Color(0xFFC0CAF5),
      subtle: Color(0xFF8F9BC4),
      teal: Color(0xFF7DCFFF),
      frost: Color(0xFF7AA2F7),
      ice: Color(0xFF9AA5CE),
      ocean: Color(0xFF5475C4),
      red: Color(0xFFF7768E),
      orange: Color(0xFFFF9E64),
      yellow: Color(0xFFE0AF68),
      green: Color(0xFF9ECE6A),
      purple: Color(0xFFBB9AF7),
      btnTop: Color(0xFF6486D6),
      btnBottom: Color(0xFF5071C0),
      btnInk: Color(0xFFF2F5FF),
      graphPill0: Color(0xFF222D4D),
      graphPill1: Color(0xFF1F3447),
      graphPill2: Color(0xFF263322),
      graphPill3: Color(0xFF382F20),
    ),
  ),
  AppThemeSpec(
    id: AppThemeId.gruvbox,
    swatches: [
      Color(0xFF282828),
      Color(0xFF83A598),
      Color(0xFFB8BB26),
      Color(0xFFFABD2F),
    ],
    palette: AppThemePalette(
      canvas: Color(0xFF282828),
      chrome: Color(0xFF1D2021),
      surface: Color(0xFF32302F),
      popover: Color(0xFF2E2C2B),
      raised: Color(0xFF3C3836),
      hover: Color(0xFF494441),
      active: Color(0xFF3A4A46),
      border: Color(0xFF504945),
      borderStrong: Color(0xFF665C54),
      inputBorder: Color(0xFF5A524C),
      ink: Color(0xFFFBF1C7),
      muted: Color(0xFFEBDBB2),
      subtle: Color(0xFFBDAE93),
      teal: Color(0xFF8EC07C),
      frost: Color(0xFF83A598),
      ice: Color(0xFFA8B8A0),
      ocean: Color(0xFF458588),
      red: Color(0xFFEA6962),
      orange: Color(0xFFFE8019),
      yellow: Color(0xFFFABD2F),
      green: Color(0xFFB8BB26),
      purple: Color(0xFFD3869B),
      btnTop: Color(0xFF529497),
      btnBottom: Color(0xFF458588),
      btnInk: Color(0xFFFBF1C7),
      graphPill0: Color(0xFF253636),
      graphPill1: Color(0xFF293628),
      graphPill2: Color(0xFF34361F),
      graphPill3: Color(0xFF3D311C),
    ),
  ),
];

AppThemeSpec getThemeSpec(AppThemeId id) {
  return kAppThemeSpecs.firstWhere(
    (spec) => spec.id == id,
    orElse: () => kAppThemeSpecs.first,
  );
}

ThemeData buildAppThemeData(AppThemeSpec spec) {
  final p = spec.palette;
  final colorScheme = ColorScheme.dark(
    primary: p.frost,
    onPrimary: p.chrome,
    primaryContainer: p.active,
    onPrimaryContainer: p.ink,
    secondary: p.teal,
    onSecondary: p.chrome,
    surface: p.surface,
    onSurface: p.ink,
    surfaceContainerLowest: p.chrome,
    surfaceContainerLow: p.canvas,
    surfaceContainer: p.surface,
    surfaceContainerHigh: p.raised,
    surfaceContainerHighest: p.hover,
    onSurfaceVariant: p.muted,
    outline: p.borderStrong,
    outlineVariant: p.border,
    error: p.red,
    onError: p.ink,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: p.canvas,
    canvasColor: p.canvas,
    dividerColor: p.border,
    extensions: [p],
    appBarTheme: AppBarTheme(
      backgroundColor: p.chrome,
      foregroundColor: p.ink,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      scrolledUnderElevation: 0,
      iconTheme: IconThemeData(color: p.muted, size: 20),
      titleTextStyle: TextStyle(
        color: p.ink,
        fontSize: 15,
        fontWeight: FontWeight.w600,
        letterSpacing: -0.2,
      ),
      shape: Border(bottom: BorderSide(color: p.border)),
    ),
    iconTheme: IconThemeData(color: p.muted, size: 18),
    textTheme: TextTheme(
      titleLarge: TextStyle(
        color: p.ink,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.3,
      ),
      titleMedium: TextStyle(
        color: p.ink,
        fontWeight: FontWeight.w600,
        letterSpacing: -0.2,
      ),
      titleSmall: TextStyle(color: p.ink, fontWeight: FontWeight.w600),
      bodyLarge: TextStyle(color: p.ink),
      bodyMedium: TextStyle(color: p.muted),
      bodySmall: TextStyle(color: p.subtle),
      labelLarge: TextStyle(color: p.ink, fontWeight: FontWeight.w600),
      labelMedium: TextStyle(color: p.muted, fontWeight: FontWeight.w600),
      labelSmall: TextStyle(
        color: p.subtle,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.6,
      ),
    ),
    cardTheme: CardThemeData(
      color: p.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(color: p.border),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: p.raised,
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      labelStyle: TextStyle(color: p.muted, fontSize: 12),
      floatingLabelStyle: TextStyle(color: p.frost, fontSize: 12),
      hintStyle: TextStyle(color: p.subtle, fontSize: 13),
      prefixIconColor: p.muted,
      suffixIconColor: p.muted,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: p.inputBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: p.inputBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: p.frost, width: 1.4),
      ),
      disabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: p.border.withValues(alpha: 0.6)),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: p.btnBottom,
        foregroundColor: p.btnInk,
        disabledBackgroundColor: p.btnBottom.withValues(alpha: 0.4),
        disabledForegroundColor: p.btnInk.withValues(alpha: 0.6),
        minimumSize: const Size(0, 42),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: BorderSide(color: p.frost.withValues(alpha: 0.35)),
        ),
        textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        backgroundColor: p.raised,
        foregroundColor: p.ink,
        disabledForegroundColor: p.subtle,
        minimumSize: const Size(0, 42),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        side: BorderSide(color: p.borderStrong),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        textStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: p.chrome,
      surfaceTintColor: Colors.transparent,
      indicatorColor: p.active,
      height: 62,
      labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      iconTheme: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) {
          return IconThemeData(color: p.frost, size: 21);
        }
        return IconThemeData(color: p.subtle, size: 20);
      }),
      labelTextStyle: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) {
          return TextStyle(
            color: p.ink,
            fontSize: 11,
            fontWeight: FontWeight.w600,
          );
        }
        return TextStyle(
          color: p.subtle,
          fontSize: 11,
          fontWeight: FontWeight.w500,
        );
      }),
    ),
    navigationRailTheme: NavigationRailThemeData(
      backgroundColor: p.chrome,
      indicatorColor: p.active,
      selectedIconTheme: IconThemeData(color: p.frost, size: 21),
      unselectedIconTheme: IconThemeData(color: p.subtle, size: 20),
      selectedLabelTextStyle: TextStyle(
        color: p.ink,
        fontSize: 11,
        fontWeight: FontWeight.w600,
      ),
      unselectedLabelTextStyle: TextStyle(
        color: p.subtle,
        fontSize: 11,
        fontWeight: FontWeight.w500,
      ),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: p.popover,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(14)),
        side: BorderSide(color: p.borderStrong),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: p.popover,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: p.borderStrong),
      ),
    ),
    datePickerTheme: DatePickerThemeData(
      backgroundColor: p.popover,
      surfaceTintColor: Colors.transparent,
      headerBackgroundColor: p.chrome,
      headerForegroundColor: p.ink,
      weekdayStyle: TextStyle(
        color: p.subtle,
        fontWeight: FontWeight.w600,
        fontSize: 12,
      ),
      dayForegroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.btnInk;
        if (states.contains(WidgetState.disabled)) {
          return p.subtle.withValues(alpha: 0.45);
        }
        return p.ink;
      }),
      dayBackgroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.btnBottom;
        return Colors.transparent;
      }),
      todayForegroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.btnInk;
        return p.frost;
      }),
      todayBorder: BorderSide(color: p.frost),
      yearForegroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.btnInk;
        return p.ink;
      }),
      yearBackgroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.btnBottom;
        return Colors.transparent;
      }),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: p.popover,
      contentTextStyle: TextStyle(color: p.ink, fontSize: 13),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: BorderSide(color: p.borderStrong),
      ),
    ),
    dividerTheme: DividerThemeData(color: p.border, thickness: 1, space: 1),
  );
}
