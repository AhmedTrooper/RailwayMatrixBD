import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../controllers/route_search_controller.dart';
import '../controllers/train_controller.dart';

String? _cleanTime(String? raw) {
  if (raw == null) return null;
  final clean = raw.trim().replaceAll(
    RegExp(r'\s*BST$', caseSensitive: false),
    '',
  );
  if (clean.isEmpty || clean == '---') return null;
  return clean;
}

String? _formatDuration(String? raw) {
  if (raw == null) return null;
  final clean = raw.trim();
  if (clean.isEmpty || clean == '---') return null;
  final m = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(clean);
  if (m == null) return clean;
  final h = int.parse(m.group(1)!);
  final min = int.parse(m.group(2)!);
  if (h == 0 && min == 0) return null;
  if (h == 0) return '${min}m';
  if (min == 0) return '${h}h';
  return '${h}h ${min}m';
}

String? _formatHalt(String? raw) {
  if (raw == null) return null;
  final clean = raw.trim();
  final mins = int.tryParse(clean);
  if (mins == null || mins <= 0) return null;
  return '${mins}m halt';
}

class StopTimelineScreen extends ConsumerWidget {
  const StopTimelineScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;
    final train = ref.watch(trainControllerProvider);
    final search = ref.watch(routeSearchControllerProvider);
    final stops = train.routeInfo?.stops ?? const [];
    final offsets = train.stopDayOffsets;

    final startIdx = search.startStation != null
        ? stops.indexWhere(
            (s) => normalizeCity(s.city) == normalizeCity(search.startStation!),
          )
        : -1;
    final endIdx = search.endStation != null
        ? stops.indexWhere(
            (s) => normalizeCity(s.city) == normalizeCity(search.endStation!),
          )
        : -1;
    final hasRange = startIdx >= 0 && endIdx > startIdx;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          train.routeInfo?.trainName ?? 'Full Stop Timeline',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        actions: [
          if (stops.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: p.ocean.withValues(alpha: 0.25),
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: p.frost.withValues(alpha: 0.35)),
                  ),
                  child: Text(
                    '${stops.length} stops',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: p.frost,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
      body: stops.isEmpty
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(LucideIcons.route, size: 32, color: p.subtle),
                    const SizedBox(height: 10),
                    Text(
                      'No train route loaded yet.',
                      style: TextStyle(fontSize: 14, color: p.muted),
                    ),
                  ],
                ),
              ),
            )
          : Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: ListView.builder(
                  padding: const EdgeInsets.all(14),
                  itemCount: stops.length + 2,
                  itemBuilder: (context, index) {
                    if (index == 0) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Text(
                          '▲ START OF ROUTE',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                            color: p.subtle,
                          ),
                        ),
                      );
                    }
                    if (index == stops.length + 1) {
                      return Padding(
                        padding: const EdgeInsets.only(top: 10),
                        child: Text(
                          '▼ END OF ROUTE',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                            color: p.subtle,
                          ),
                        ),
                      );
                    }

                    final i = index - 1;
                    final stop = stops[i];
                    final isFirst = i == 0;
                    final isLast = i == stops.length - 1;
                    final isSelStart = hasRange && i == startIdx;
                    final isSelEnd = hasRange && i == endIdx;
                    final inRange = hasRange && i >= startIdx && i <= endIdx;
                    final dayOffset = offsets != null && i < offsets.length
                        ? offsets[i]
                        : 0;

                    final arr = _cleanTime(stop.arrivalTime);
                    final dep = _cleanTime(stop.departureTime);
                    final halt = _formatHalt(stop.halt);
                    final duration = _formatDuration(stop.duration);

                    final dotFill = isFirst
                        ? p.ocean
                        : isLast
                        ? p.green
                        : (isSelStart || isSelEnd)
                        ? p.frost
                        : p.surface;
                    final dotBorder = isFirst
                        ? p.frost
                        : isLast
                        ? p.ink
                        : (isSelStart || isSelEnd)
                        ? p.ink
                        : inRange
                        ? p.ice
                        : p.borderStrong;

                    return IntrinsicHeight(
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              SizedBox(
                                width: 22,
                                child: Column(
                                  children: [
                                    Expanded(
                                      child: Container(
                                        width: 2,
                                        color: isFirst
                                            ? Colors.transparent
                                            : (hasRange &&
                                                  i > startIdx &&
                                                  i <= endIdx)
                                            ? p.frost
                                            : p.borderStrong,
                                      ),
                                    ),
                                    Container(
                                      width: 12,
                                      height: 12,
                                      decoration: BoxDecoration(
                                        color: dotFill,
                                        shape: BoxShape.circle,
                                        border: Border.all(
                                          color: dotBorder,
                                          width: 2,
                                        ),
                                      ),
                                    ),
                                    Expanded(
                                      child: Container(
                                        width: 2,
                                        color: isLast
                                            ? Colors.transparent
                                            : (hasRange &&
                                                  i >= startIdx &&
                                                  i < endIdx)
                                            ? p.frost
                                            : p.borderStrong,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 10,
                                  ),
                                  decoration: BoxDecoration(
                                    border: isLast
                                        ? null
                                        : Border(
                                            bottom: BorderSide(
                                              color: p.border.withValues(
                                                alpha: 0.7,
                                              ),
                                            ),
                                          ),
                                  ),
                                  child: Wrap(
                                    spacing: 8,
                                    runSpacing: 6,
                                    alignment: WrapAlignment.spaceBetween,
                                    crossAxisAlignment:
                                        WrapCrossAlignment.center,
                                    children: [
                                      Wrap(
                                        spacing: 6,
                                        runSpacing: 4,
                                        crossAxisAlignment:
                                            WrapCrossAlignment.center,
                                        children: [
                                          Text(
                                            '${i + 1}.',
                                            style: TextStyle(
                                              fontSize: 11.5,
                                              color: p.subtle,
                                            ),
                                          ),
                                          Text(
                                            displayCityName(stop.city),
                                            style: TextStyle(
                                              fontSize: 13.5,
                                              fontWeight:
                                                  (isFirst ||
                                                      isLast ||
                                                      isSelStart ||
                                                      isSelEnd)
                                                  ? FontWeight.w700
                                                  : FontWeight.w500,
                                              color:
                                                  (isFirst ||
                                                      isLast ||
                                                      isSelStart ||
                                                      isSelEnd)
                                                  ? p.ink
                                                  : p.muted,
                                            ),
                                          ),
                                          if (isFirst)
                                            _StopBadge(
                                              'Origin',
                                              p.frost,
                                              p.ocean,
                                            ),
                                          if (isLast)
                                            _StopBadge(
                                              'Terminus',
                                              p.green,
                                              p.green,
                                            ),
                                          if (isSelStart)
                                            _StopBadge(
                                              'Selected Start',
                                              p.teal,
                                              p.teal,
                                            ),
                                          if (isSelEnd)
                                            _StopBadge(
                                              'Selected Dest',
                                              p.teal,
                                              p.teal,
                                            ),
                                          if (dayOffset > 0)
                                            _StopBadge(
                                              '+${dayOffset}d',
                                              p.yellow,
                                              p.yellow,
                                            ),
                                        ],
                                      ),
                                      Wrap(
                                        spacing: 5,
                                        runSpacing: 4,
                                        children: [
                                          if (arr != null)
                                            _StopBadge(
                                              'Arr $arr',
                                              p.green,
                                              p.green,
                                            ),
                                          if (dep != null)
                                            _StopBadge(
                                              'Dep $dep',
                                              p.frost,
                                              p.ocean,
                                            ),
                                          if (halt != null)
                                            _StopBadge(halt, p.muted, p.raised),
                                          if (duration != null)
                                            _StopBadge(
                                              '+$duration',
                                              p.muted,
                                              p.raised,
                                            ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                        .animate(delay: (i * 18).clamp(0, 220).ms)
                        .fadeIn(duration: 180.ms);
                  },
                ),
              ),
            ),
    );
  }
}

class _StopBadge extends StatelessWidget {
  const _StopBadge(this.label, this.fg, this.accent);

  final String label;
  final Color fg;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final isNeutral = accent == p.raised;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: isNeutral ? p.raised : accent.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(5),
        border: Border.all(
          color: isNeutral ? p.borderStrong : fg.withValues(alpha: 0.35),
        ),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w600,
          color: fg,
        ),
      ),
    );
  }
}
