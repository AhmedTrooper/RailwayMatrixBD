import 'package:animations/animations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/theme/app_theme_palette.dart';
import '../../core/theme/theme_controller.dart';
import '../../features/auth/presentation/controllers/auth_controller.dart';
import '../../features/auth/presentation/screens/session_screen.dart';
import '../../features/settings/presentation/screens/settings_screen.dart';
import '../../features/settings/presentation/widgets/theme_picker_grid.dart';
import '../../features/ticket_solver/presentation/screens/solver_screen.dart';
import '../../features/ticket_solver/presentation/screens/stop_timeline_screen.dart';
import 'app_routes.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: AppRoutes.solver,
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return _ResponsiveAppShell(navigationShell: navigationShell);
        },
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.solver,
                name: 'solver',
                builder: (context, state) => const SolverScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.session,
                name: 'session',
                builder: (context, state) => const SessionScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.settings,
                name: 'settings',
                builder: (context, state) => const SettingsScreen(),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: AppRoutes.stops,
        name: 'stops',
        pageBuilder: (context, state) {
          return CustomTransitionPage<void>(
            key: state.pageKey,
            child: const StopTimelineScreen(),
            transitionsBuilder:
                (context, animation, secondaryAnimation, child) {
                  return SharedAxisTransition(
                    animation: animation,
                    secondaryAnimation: secondaryAnimation,
                    transitionType: SharedAxisTransitionType.horizontal,
                    child: child,
                  );
                },
          );
        },
      ),
    ],
  );
});

class _ResponsiveAppShell extends ConsumerWidget {
  const _ResponsiveAppShell({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  void _onDestinationSelected(int index) {
    navigationShell.goBranch(
      index,
      initialLocation: index == navigationShell.currentIndex,
    );
  }

  Future<void> _openQuickThemeSheet(BuildContext context) async {
    final p = context.palette;
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Icon(LucideIcons.palette, size: 16, color: p.frost),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Appearance · 6 Themes',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: p.ink,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(ctx).pop(),
                    icon: Icon(LucideIcons.x, size: 17, color: p.muted),
                    visualDensity: VisualDensity.compact,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const ThemePickerGrid(),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;
    final auth = ref.watch(authControllerProvider);
    final activeSpec = ref.watch(activeThemeSpecProvider);

    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final useRail = width >= 840;
        final showThemeText = width >= 430;
        final showAuthText = width >= 310;

        final appBar = AppBar(
          toolbarHeight: 50,
          titleSpacing: 12,
          title: Row(
            children: [
              Icon(LucideIcons.trainFront, size: 17, color: p.frost),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  width < 320 ? 'Railway BD' : 'Railway Matrix BD',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          actions: [
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () => _openQuickThemeSheet(context),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: p.surface,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: p.border),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: activeSpec.swatches[1],
                          border: Border.all(color: p.borderStrong),
                        ),
                      ),
                      if (showThemeText) ...[
                        const SizedBox(width: 6),
                        ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 112),
                          child: Text(
                            activeSpec.id.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: p.muted,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            Padding(
              padding: const EdgeInsets.only(right: 10, top: 8, bottom: 8),
              child: InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () => _onDestinationSelected(1),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: auth.isComplete
                        ? p.surface
                        : p.yellow.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: auth.isComplete
                          ? p.border
                          : p.yellow.withValues(alpha: 0.4),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7,
                        height: 7,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: auth.isComplete ? p.green : p.yellow,
                        ),
                      ),
                      const SizedBox(width: 5),
                      Icon(
                        LucideIcons.keyRound,
                        size: 12,
                        color: auth.isComplete ? p.muted : p.yellow,
                      ),
                      if (showAuthText) ...[
                        const SizedBox(width: 5),
                        Text(
                          auth.isComplete ? 'Ready' : 'Setup',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: auth.isComplete ? p.muted : p.yellow,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ],
        );

        if (useRail) {
          return Scaffold(
            appBar: appBar,
            body: Row(
              children: [
                NavigationRail(
                  selectedIndex: navigationShell.currentIndex,
                  onDestinationSelected: _onDestinationSelected,
                  labelType: NavigationRailLabelType.all,
                  minWidth: 68,
                  destinations: const [
                    NavigationRailDestination(
                      icon: Icon(LucideIcons.ticket),
                      label: Text('Solver'),
                    ),
                    NavigationRailDestination(
                      icon: Icon(LucideIcons.keyRound),
                      label: Text('Session'),
                    ),
                    NavigationRailDestination(
                      icon: Icon(LucideIcons.palette),
                      label: Text('Themes'),
                    ),
                  ],
                ),
                VerticalDivider(width: 1, thickness: 1, color: p.border),
                Expanded(child: navigationShell),
              ],
            ),
          );
        }

        return Scaffold(
          appBar: appBar,
          body: navigationShell,
          bottomNavigationBar: Container(
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: p.border)),
            ),
            child: NavigationBar(
              selectedIndex: navigationShell.currentIndex,
              onDestinationSelected: _onDestinationSelected,
              destinations: const [
                NavigationDestination(
                  icon: Icon(LucideIcons.ticket),
                  label: 'Solver',
                ),
                NavigationDestination(
                  icon: Icon(LucideIcons.keyRound),
                  label: 'Session',
                ),
                NavigationDestination(
                  icon: Icon(LucideIcons.palette),
                  label: 'Themes',
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
