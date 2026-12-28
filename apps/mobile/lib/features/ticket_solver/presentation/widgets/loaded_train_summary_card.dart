import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../controllers/train_controller.dart';

String? _formatTotalDuration(String? raw) {
  if (raw == null || raw.trim().isEmpty) return null;
  final m = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(raw.trim());
  if (m == null) return raw;
  final h = int.parse(m.group(1)!);
  final min = int.parse(m.group(2)!);
  if (h == 0) return '${min}m';
  if (min == 0) return '${h}h';
  return '${h}h ${min}m';
}

class LoadedTrainSummaryCard extends ConsumerWidget {
  const LoadedTrainSummaryCard({super.key, required this.onOpenStops});

  final VoidCallback onOpenStops;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final routeInfo = ref.watch(
      trainControllerProvider.select((s) => s.routeInfo),
    );
    if (routeInfo == null) return const SizedBox.shrink();

    final p = context.palette;
    final duration = _formatTotalDuration(routeInfo.totalDuration);
    final offDays = routeInfo.offDays;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 2),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  'LOADED TRAIN',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.8,
                    color: p.subtle,
                  ),
                ),
              ),
              InkWell(
                borderRadius: BorderRadius.circular(6),
                onTap: onOpenStops,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 3,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${routeInfo.stops.length} Stops',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: p.frost,
                        ),
                      ),
                      const SizedBox(width: 3),
                      Icon(LucideIcons.chevronRight, size: 13, color: p.frost),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        Card(
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 9,
                ),
                decoration: BoxDecoration(
                  color: p.chrome.withValues(alpha: 0.65),
                  border: Border(bottom: BorderSide(color: p.border)),
                ),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.trainFront, size: 14, color: p.frost),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(
                            routeInfo.trainName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: p.ink,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (duration != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: p.raised,
                          borderRadius: BorderRadius.circular(5),
                          border: Border.all(color: p.border),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(LucideIcons.clock, size: 10, color: p.muted),
                            const SizedBox(width: 4),
                            Text(
                              duration,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                                color: p.muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (routeInfo.days.isNotEmpty) ...[
                      Text(
                        'RUNNING DAYS',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.7,
                          color: p.subtle,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 5,
                        runSpacing: 5,
                        children: [
                          for (final day in routeInfo.days)
                            _DayPill(label: day, color: p.green),
                        ],
                      ),
                      const SizedBox(height: 10),
                    ],
                    Text(
                      offDays.isEmpty ? 'RUNS DAILY (NO OFF DAY)' : 'OFF DAY',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.7,
                        color: offDays.isEmpty ? p.green : p.red,
                      ),
                    ),
                    if (offDays.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 5,
                        runSpacing: 5,
                        children: [
                          for (final day in offDays)
                            _DayPill(label: day, color: p.red),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    ).animate().fadeIn(duration: 220.ms).slideY(begin: 0.03, end: 0);
  }
}

class _DayPill extends StatelessWidget {
  const _DayPill({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}
