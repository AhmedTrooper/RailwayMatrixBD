import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/theme_controller.dart';
import 'router/app_router.dart';

class RailwayMatrixApp extends ConsumerWidget {
  const RailwayMatrixApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeData = ref.watch(appThemeDataProvider);
    final router = ref.watch(appRouterProvider);

    return MaterialApp.router(
      title: 'Railway Matrix BD',
      debugShowCheckedModeBanner: false,
      theme: themeData,
      themeAnimationDuration: const Duration(milliseconds: 240),
      themeAnimationCurve: Curves.easeOutCubic,
      routerConfig: router,
    );
  }
}
