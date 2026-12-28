import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../app/router/app_routes.dart';
import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../../../auth/presentation/widgets/auth_status_banner.dart';
import '../../domain/entities/route_search_models.dart';
import '../controllers/journey_controller.dart';
import '../controllers/route_search_controller.dart';
import '../controllers/train_controller.dart';
import '../widgets/available_trains_list.dart';
import '../widgets/cache_advisory_card.dart';
import '../widgets/corridor_date_card.dart';
import '../widgets/loaded_train_summary_card.dart';
import '../widgets/segmented_finder_card.dart';
import '../widgets/train_selection_card.dart';

class SolverScreen extends ConsumerWidget {
  const SolverScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;

    // Show user-facing SnackBars when TrainController emits feedback.
    ref.listen<TrainFeedbackMessage?>(
      trainControllerProvider.select((s) => s.lastFeedback),
      (prev, next) {
        if (next == null || next == prev) return;
        final color = next.isError
            ? p.red
            : next.isWarning
            ? p.yellow
            : p.green;
        final icon = next.isError
            ? LucideIcons.circleAlert
            : next.isWarning
            ? LucideIcons.triangleAlert
            : LucideIcons.circleCheck;
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(
              content: Row(
                children: [
                  Icon(icon, size: 16, color: color),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${next.title}: ${next.message}',
                      style: TextStyle(color: p.ink, fontSize: 12),
                    ),
                  ),
                ],
              ),
            ),
          );
        ref.read(trainControllerProvider.notifier).clearFeedback();
      },
    );

    final auth = ref.watch(authControllerProvider);
    final journey = ref.watch(journeyControllerProvider);
    final train = ref.watch(trainControllerProvider);
    final search = ref.watch(routeSearchControllerProvider);
    final hasMatchingRoute = train.hasMatchingRoute(journey.journeyDateIso);

    final step1Done = train.userTrainName != null;
    final step2Done = hasMatchingRoute;
    final step3Done =
        hasMatchingRoute && search.result?.status == SearchOutcomeStatus.found;

    final inspectorColumn = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _WorkflowStepsBar(
          step1Done: step1Done,
          step2Done: step2Done,
          step3Done: step3Done,
        ),
        const SizedBox(height: 12),
        if (!auth.isComplete) ...[
          AuthStatusBanner(onSetupTap: () => context.go(AppRoutes.session)),
          const SizedBox(height: 12),
        ],
        const CorridorDateCard(),
        const SizedBox(height: 10),
        const AvailableTrainsList(),
        if (train.isTrainListLoading ||
            train.userTrainList.isNotEmpty ||
            train.hasSearchedTrains)
          const SizedBox(height: 10),
        if (journey.originStation != null ||
            journey.destinationStation != null ||
            train.userTrainName != null) ...[
          _JourneySummaryStrip(
            dateLabel: journey.formattedRailwayDate,
            trainName: train.userTrainName,
            origin: journey.originStation,
            destination: journey.destinationStation,
          ),
          const SizedBox(height: 10),
        ],
        const TrainSelectionCard(),
        if (hasMatchingRoute) ...[
          const SizedBox(height: 14),
          Divider(color: p.border),
          const SizedBox(height: 12),
          LoadedTrainSummaryCard(
            onOpenStops: () => context.push(AppRoutes.stops),
          ),
        ],
      ],
    );

    final workspaceColumn = hasMatchingRoute
        ? const SegmentedFinderCard()
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CacheAdvisoryCard(),
              const SizedBox(height: 12),
              _EmptyWorkspaceCard(
                hasToken: auth.hasToken,
                hasSsdk: auth.hasSsdk,
                hasUudid: auth.hasUudid,
                onManageSession: () => context.go(AppRoutes.session),
              ),
            ],
          );

    return LayoutBuilder(
      builder: (context, constraints) {
        final isSplitDesktop = constraints.maxWidth >= 860;
        if (isSplitDesktop) {
          final inspectorWidth = constraints.maxWidth >= 1360 ? 410.0 : 370.0;
          return Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                width: inspectorWidth,
                decoration: BoxDecoration(
                  color: p.chrome,
                  border: Border(right: BorderSide(color: p.border)),
                ),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(14),
                  child: inspectorColumn,
                ),
              ),
              Expanded(
                child: Container(
                  color: p.canvas,
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(16),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1120),
                        child: workspaceColumn,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        }

        // Mobile / narrow portrait layout (240px -> 859px)
        return SingleChildScrollView(
          padding: const EdgeInsets.all(12),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  inspectorColumn,
                  const SizedBox(height: 14),
                  workspaceColumn,
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _WorkflowStepsBar extends StatelessWidget {
  const _WorkflowStepsBar({
    required this.step1Done,
    required this.step2Done,
    required this.step3Done,
  });

  final bool step1Done;
  final bool step2Done;
  final bool step3Done;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final steps = [
      (num: 1, label: 'Train', done: step1Done, active: !step1Done),
      (
        num: 2,
        label: 'Route',
        done: step2Done,
        active: step1Done && !step2Done,
      ),
      (
        num: 3,
        label: 'Tickets',
        done: step3Done,
        active: step2Done && !step3Done,
      ),
    ];

    return Wrap(
      spacing: 4,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        for (var i = 0; i < steps.length; i++) ...[
          if (i > 0)
            Icon(LucideIcons.chevronRight, size: 13, color: p.borderStrong),
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
            decoration: BoxDecoration(
              color: steps[i].done
                  ? p.green.withValues(alpha: 0.14)
                  : steps[i].active
                  ? p.ocean.withValues(alpha: 0.24)
                  : Colors.transparent,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 16,
                  height: 16,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: steps[i].done
                        ? p.green
                        : steps[i].active
                        ? p.frost
                        : p.raised,
                  ),
                  child: steps[i].done
                      ? Icon(LucideIcons.check, size: 10, color: p.chrome)
                      : Text(
                          '${steps[i].num}',
                          style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w800,
                            color: steps[i].active ? p.chrome : p.subtle,
                          ),
                        ),
                ),
                const SizedBox(width: 5),
                Text(
                  steps[i].label,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: steps[i].done
                        ? p.green
                        : steps[i].active
                        ? p.ink
                        : p.subtle,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _JourneySummaryStrip extends StatelessWidget {
  const _JourneySummaryStrip({
    required this.dateLabel,
    this.trainName,
    this.origin,
    this.destination,
  });

  final String dateLabel;
  final String? trainName;
  final String? origin;
  final String? destination;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        child: Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            _StripBadge(
              icon: LucideIcons.calendar,
              label: dateLabel,
              bg: p.ocean.withValues(alpha: 0.22),
              border: p.frost.withValues(alpha: 0.35),
              fg: p.frost,
            ),
            if (trainName != null)
              _StripBadge(
                icon: LucideIcons.trainFront,
                label: trainName!,
                bg: p.raised,
                border: p.border,
                fg: p.ink,
                iconColor: p.frost,
              ),
            if (origin != null || destination != null)
              _StripBadge(
                icon: LucideIcons.mapPin,
                label: '${origin ?? '—'} → ${destination ?? '—'}',
                bg: p.raised,
                border: p.border,
                fg: p.muted,
                iconColor: p.frost,
              ),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 180.ms);
  }
}

class _StripBadge extends StatelessWidget {
  const _StripBadge({
    required this.icon,
    required this.label,
    required this.bg,
    required this.border,
    required this.fg,
    this.iconColor,
  });

  final IconData icon;
  final String label;
  final Color bg;
  final Color border;
  final Color fg;
  final Color? iconColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 11.5, color: iconColor ?? fg),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: fg,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyWorkspaceCard extends StatelessWidget {
  const _EmptyWorkspaceCard({
    required this.hasToken,
    required this.hasSsdk,
    required this.hasUudid,
    required this.onManageSession,
  });

  final bool hasToken;
  final bool hasSsdk;
  final bool hasUudid;
  final VoidCallback onManageSession;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final openThrough = isoToRailwayDate(maxBookableIsoDate());

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
            child: Column(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: p.raised,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: p.borderStrong),
                  ),
                  child: Icon(LucideIcons.route, size: 20, color: p.frost),
                ),
                const SizedBox(height: 12),
                Text(
                  'No train route loaded',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: p.ink,
                  ),
                ),
                const SizedBox(height: 6),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: Text(
                    'Choose a corridor and date or pick a train directly, then tap '
                    'Load Train Route to inspect stops and solve split tickets.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 12,
                      height: 1.45,
                      color: p.subtle,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Divider(color: p.border, height: 1),
          _SpecItem(
            title: 'ADVANCE WINDOW',
            meta:
                '10d through Dec 28 · Dec 29–31 freeze · 7d from Jan 01, 2027',
            value: 'Open through $openThrough',
          ),
          Divider(color: p.border, height: 1),
          const _SpecItem(
            title: 'SEARCH STRATEGY',
            meta: 'Direct first, dead-end pruning, 1s pacing (2s retry), instant Stop',
            value: 'Sequential 1–4 tickets',
          ),
          Divider(color: p.border, height: 1),
          const _SpecItem(
            title: 'SEAT ACCOUNTING',
            meta:
                '10-minute local SQLite cache · shows Total, Online & Counter',
            value: 'Counter + Online split',
          ),
          Divider(color: p.border, height: 1),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            color: p.chrome.withValues(alpha: 0.65),
            child: Wrap(
              spacing: 10,
              runSpacing: 8,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.keyRound, size: 12, color: p.frost),
                        const SizedBox(width: 4),
                        Text(
                          'Session:',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: p.subtle,
                          ),
                        ),
                      ],
                    ),
                    _DotTag('Token', hasToken),
                    _DotTag('SSDK', hasSsdk),
                    _DotTag('UUDID', hasUudid),
                  ],
                ),
                InkWell(
                  onTap: onManageSession,
                  borderRadius: BorderRadius.circular(6),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 3,
                    ),
                    child: Text(
                      'Manage Session',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: p.frost,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 240.ms).slideY(begin: 0.02, end: 0);
  }
}

class _SpecItem extends StatelessWidget {
  const _SpecItem({
    required this.title,
    required this.meta,
    required this.value,
  });

  final String title;
  final String meta;
  final String value;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      child: Wrap(
        spacing: 12,
        runSpacing: 4,
        alignment: WrapAlignment.spaceBetween,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.7,
                  color: p.subtle,
                ),
              ),
              const SizedBox(height: 2),
              Text(meta, style: TextStyle(fontSize: 11, color: p.subtle)),
            ],
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: p.ink,
            ),
          ),
        ],
      ),
    );
  }
}

class _DotTag extends StatelessWidget {
  const _DotTag(this.label, this.ok);

  final String label;
  final bool ok;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: p.canvas,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: p.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: ok ? p.green : p.yellow,
            ),
          ),
          const SizedBox(width: 5),
          Text(label, style: TextStyle(fontSize: 10.5, color: p.muted)),
        ],
      ),
    );
  }
}
