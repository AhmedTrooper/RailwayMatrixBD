import 'package:flutter/material.dart';

@immutable
class AppThemePalette extends ThemeExtension<AppThemePalette> {
  const AppThemePalette({
    required this.canvas,
    required this.chrome,
    required this.surface,
    required this.popover,
    required this.raised,
    required this.hover,
    required this.active,
    required this.border,
    required this.borderStrong,
    required this.inputBorder,
    required this.ink,
    required this.muted,
    required this.subtle,
    required this.teal,
    required this.frost,
    required this.ice,
    required this.ocean,
    required this.red,
    required this.orange,
    required this.yellow,
    required this.green,
    required this.purple,
    required this.btnTop,
    required this.btnBottom,
    required this.btnInk,
    required this.graphPill0,
    required this.graphPill1,
    required this.graphPill2,
    required this.graphPill3,
  });

  final Color canvas;
  final Color chrome;
  final Color surface;
  final Color popover;
  final Color raised;
  final Color hover;
  final Color active;
  final Color border;
  final Color borderStrong;
  final Color inputBorder;
  final Color ink;
  final Color muted;
  final Color subtle;

  final Color teal;
  final Color frost;
  final Color ice;
  final Color ocean;
  final Color red;
  final Color orange;
  final Color yellow;
  final Color green;
  final Color purple;

  final Color btnTop;
  final Color btnBottom;
  final Color btnInk;

  final Color graphPill0;
  final Color graphPill1;
  final Color graphPill2;
  final Color graphPill3;

  @override
  AppThemePalette copyWith({
    Color? canvas,
    Color? chrome,
    Color? surface,
    Color? popover,
    Color? raised,
    Color? hover,
    Color? active,
    Color? border,
    Color? borderStrong,
    Color? inputBorder,
    Color? ink,
    Color? muted,
    Color? subtle,
    Color? teal,
    Color? frost,
    Color? ice,
    Color? ocean,
    Color? red,
    Color? orange,
    Color? yellow,
    Color? green,
    Color? purple,
    Color? btnTop,
    Color? btnBottom,
    Color? btnInk,
    Color? graphPill0,
    Color? graphPill1,
    Color? graphPill2,
    Color? graphPill3,
  }) {
    return AppThemePalette(
      canvas: canvas ?? this.canvas,
      chrome: chrome ?? this.chrome,
      surface: surface ?? this.surface,
      popover: popover ?? this.popover,
      raised: raised ?? this.raised,
      hover: hover ?? this.hover,
      active: active ?? this.active,
      border: border ?? this.border,
      borderStrong: borderStrong ?? this.borderStrong,
      inputBorder: inputBorder ?? this.inputBorder,
      ink: ink ?? this.ink,
      muted: muted ?? this.muted,
      subtle: subtle ?? this.subtle,
      teal: teal ?? this.teal,
      frost: frost ?? this.frost,
      ice: ice ?? this.ice,
      ocean: ocean ?? this.ocean,
      red: red ?? this.red,
      orange: orange ?? this.orange,
      yellow: yellow ?? this.yellow,
      green: green ?? this.green,
      purple: purple ?? this.purple,
      btnTop: btnTop ?? this.btnTop,
      btnBottom: btnBottom ?? this.btnBottom,
      btnInk: btnInk ?? this.btnInk,
      graphPill0: graphPill0 ?? this.graphPill0,
      graphPill1: graphPill1 ?? this.graphPill1,
      graphPill2: graphPill2 ?? this.graphPill2,
      graphPill3: graphPill3 ?? this.graphPill3,
    );
  }

  @override
  AppThemePalette lerp(ThemeExtension<AppThemePalette>? other, double t) {
    if (other is! AppThemePalette) return this;
    return AppThemePalette(
      canvas: Color.lerp(canvas, other.canvas, t)!,
      chrome: Color.lerp(chrome, other.chrome, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      popover: Color.lerp(popover, other.popover, t)!,
      raised: Color.lerp(raised, other.raised, t)!,
      hover: Color.lerp(hover, other.hover, t)!,
      active: Color.lerp(active, other.active, t)!,
      border: Color.lerp(border, other.border, t)!,
      borderStrong: Color.lerp(borderStrong, other.borderStrong, t)!,
      inputBorder: Color.lerp(inputBorder, other.inputBorder, t)!,
      ink: Color.lerp(ink, other.ink, t)!,
      muted: Color.lerp(muted, other.muted, t)!,
      subtle: Color.lerp(subtle, other.subtle, t)!,
      teal: Color.lerp(teal, other.teal, t)!,
      frost: Color.lerp(frost, other.frost, t)!,
      ice: Color.lerp(ice, other.ice, t)!,
      ocean: Color.lerp(ocean, other.ocean, t)!,
      red: Color.lerp(red, other.red, t)!,
      orange: Color.lerp(orange, other.orange, t)!,
      yellow: Color.lerp(yellow, other.yellow, t)!,
      green: Color.lerp(green, other.green, t)!,
      purple: Color.lerp(purple, other.purple, t)!,
      btnTop: Color.lerp(btnTop, other.btnTop, t)!,
      btnBottom: Color.lerp(btnBottom, other.btnBottom, t)!,
      btnInk: Color.lerp(btnInk, other.btnInk, t)!,
      graphPill0: Color.lerp(graphPill0, other.graphPill0, t)!,
      graphPill1: Color.lerp(graphPill1, other.graphPill1, t)!,
      graphPill2: Color.lerp(graphPill2, other.graphPill2, t)!,
      graphPill3: Color.lerp(graphPill3, other.graphPill3, t)!,
    );
  }
}

extension AppThemePaletteContext on BuildContext {
  AppThemePalette get palette => Theme.of(this).extension<AppThemePalette>()!;
}
