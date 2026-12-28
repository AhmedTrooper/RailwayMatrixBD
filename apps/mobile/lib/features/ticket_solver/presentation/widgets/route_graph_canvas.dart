import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../../domain/entities/route_search_models.dart';
import '../../domain/entities/train_route_info.dart';

class RouteGraphCanvas extends StatefulWidget {
  const RouteGraphCanvas({
    super.key,
    required this.routeList,
    required this.stopsInfo,
    required this.startIndex,
    required this.endIndex,
    required this.result,
    required this.selectedSegmentIndex,
    required this.onSelectSegment,
  });

  final List<String> routeList;
  final List<TrainStopInfo> stopsInfo;
  final int startIndex;
  final int endIndex;
  final RouteSearchResult result;
  final int? selectedSegmentIndex;
  final ValueChanged<int?> onSelectSegment;

  @override
  State<RouteGraphCanvas> createState() => _RouteGraphCanvasState();
}

class _RouteGraphCanvasState extends State<RouteGraphCanvas> {
  bool _showCheckedEdges = false;
  Timer? _ageTimer;
  int _nowMs = DateTime.now().millisecondsSinceEpoch;
  final List<({int index, Rect rect})> _pillHitBoxes = [];

  @override
  void initState() {
    super.initState();
    _syncAgeTimer();
  }

  @override
  void didUpdateWidget(covariant RouteGraphCanvas oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.result.oldestCacheTimestamp !=
        widget.result.oldestCacheTimestamp) {
      _nowMs = DateTime.now().millisecondsSinceEpoch;
      _syncAgeTimer();
    }
  }

  void _syncAgeTimer() {
    _ageTimer?.cancel();
    if (widget.result.cacheHits > 0 &&
        widget.result.oldestCacheTimestamp != null) {
      _ageTimer = Timer.periodic(const Duration(seconds: 15), (_) {
        if (mounted) {
          setState(() => _nowMs = DateTime.now().millisecondsSinceEpoch);
        }
      });
    }
  }

  @override
  void dispose() {
    _ageTimer?.cancel();
    super.dispose();
  }

  String _formatRelativeAge(int timestamp) {
    final diffSec = math.max(0, (_nowMs - timestamp) ~/ 1000);
    if (diffSec < 60) return 'just now';
    final diffMin = diffSec ~/ 60;
    if (diffMin < 60) return '${diffMin}m ago';
    return '${diffMin ~/ 60}h ago';
  }

  @override
  Widget build(BuildContext context) {
    final res = widget.result;
    if (res.status != SearchOutcomeStatus.found || res.segments.isEmpty) {
      return const SizedBox.shrink();
    }

    final p = context.palette;
    final stopCount = widget.endIndex - widget.startIndex + 1;
    final pathEdgeSet = {
      for (final seg in res.segments) '${seg.fromIndex}-${seg.toIndex}',
    };
    final otherCheckedEdges = res.checkedEdges
        .where(
          (e) =>
              !pathEdgeSet.contains('${e.fromIndex}-${e.toIndex}') &&
              e.fromIndex >= widget.startIndex &&
              e.toIndex <= widget.endIndex,
        )
        .toList(growable: false);

    final stopGap = stopCount <= 5
        ? 152.0
        : stopCount <= 9
        ? 124.0
        : 108.0;
    const paddingX = 76.0;
    final canvasWidth = math.max(
      460.0,
      paddingX * 2 + math.max(1, stopCount - 1) * stopGap,
    );
    final canvasHeight = _showCheckedEdges ? 286.0 : 216.0;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: p.chrome.withValues(alpha: 0.65),
              border: Border(bottom: BorderSide(color: p.border)),
            ),
            child: Wrap(
              spacing: 10,
              runSpacing: 8,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      res.segments.length == 1
                          ? 'Direct (1 ticket)'
                          : '${res.segments.length}-ticket route',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: p.frost,
                      ),
                    ),
                    Text('•', style: TextStyle(color: p.subtle)),
                    Text(
                      'from ${res.totalMinFare.round()} TK',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: p.ink,
                      ),
                    ),
                    Text('•', style: TextStyle(color: p.subtle)),
                    Text(
                      '${res.apiCalls} API / ${res.cacheHits} cache',
                      style: TextStyle(fontSize: 11.5, color: p.muted),
                    ),
                    if (res.cacheHits > 0 && res.oldestCacheTimestamp != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: p.yellow.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: p.yellow.withValues(alpha: 0.35),
                          ),
                        ),
                        child: Text(
                          'Cached ${_formatRelativeAge(res.oldestCacheTimestamp!)}',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            color: p.yellow,
                          ),
                        ),
                      ),
                  ],
                ),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    if (widget.selectedSegmentIndex != null)
                      OutlinedButton(
                        onPressed: () => widget.onSelectSegment(null),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(0, 30),
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          textStyle: const TextStyle(fontSize: 11.5),
                        ),
                        child: const Text('Show all'),
                      ),
                    OutlinedButton.icon(
                      onPressed: () => setState(
                        () => _showCheckedEdges = !_showCheckedEdges,
                      ),
                      icon: Icon(
                        _showCheckedEdges
                            ? LucideIcons.eyeOff
                            : LucideIcons.gitBranch,
                        size: 13,
                      ),
                      label: Text(
                        _showCheckedEdges
                            ? 'Hide checked'
                            : 'Checked (${otherCheckedEdges.length})',
                      ),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 30),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        backgroundColor: _showCheckedEdges
                            ? p.active
                            : p.raised,
                        foregroundColor: _showCheckedEdges ? p.frost : p.ink,
                        side: BorderSide(
                          color: _showCheckedEdges ? p.frost : p.borderStrong,
                        ),
                        textStyle: const TextStyle(fontSize: 11.5),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
            child: GestureDetector(
              onTapUp: (details) {
                final pos = details.localPosition;
                for (final box in _pillHitBoxes) {
                  if (box.rect.inflate(10).contains(pos)) {
                    widget.onSelectSegment(box.index);
                    return;
                  }
                }
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutCubic,
                width: canvasWidth,
                height: canvasHeight,
                child: CustomPaint(
                  size: Size(canvasWidth, canvasHeight),
                  painter: _RouteGraphPainter(
                    palette: p,
                    routeList: widget.routeList,
                    stopsInfo: widget.stopsInfo,
                    startIndex: widget.startIndex,
                    endIndex: widget.endIndex,
                    result: res,
                    otherCheckedEdges: otherCheckedEdges,
                    showCheckedEdges: _showCheckedEdges,
                    selectedSegmentIndex: widget.selectedSegmentIndex,
                    stopGap: stopGap,
                    paddingX: paddingX,
                    onPillBoxesComputed: (boxes) {
                      _pillHitBoxes
                        ..clear()
                        ..addAll(boxes);
                    },
                  ),
                ),
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: p.border)),
            ),
            child: Wrap(
              spacing: 12,
              runSpacing: 6,
              alignment: WrapAlignment.spaceBetween,
              children: [
                Text(
                  'Tap any ticket arc or card below to focus. Swipe sideways to pan.',
                  style: TextStyle(fontSize: 11, color: p.subtle),
                ),
                if (_showCheckedEdges)
                  Wrap(
                    spacing: 10,
                    runSpacing: 4,
                    children: [
                      _LegendItem(label: 'Available', color: p.green),
                      _LegendItem(label: '0 seats', color: p.subtle),
                      _LegendItem(label: 'Not on sale', color: p.yellow),
                    ],
                  ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 240.ms).slideY(begin: 0.03, end: 0);
  }
}

class _LegendItem extends StatelessWidget {
  const _LegendItem({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 12, height: 2, color: color),
        const SizedBox(width: 4),
        Text(
          label,
          style: TextStyle(fontSize: 10.5, color: context.palette.muted),
        ),
      ],
    );
  }
}

class _RouteGraphPainter extends CustomPainter {
  _RouteGraphPainter({
    required this.palette,
    required this.routeList,
    required this.stopsInfo,
    required this.startIndex,
    required this.endIndex,
    required this.result,
    required this.otherCheckedEdges,
    required this.showCheckedEdges,
    required this.selectedSegmentIndex,
    required this.stopGap,
    required this.paddingX,
    required this.onPillBoxesComputed,
  });

  final AppThemePalette palette;
  final List<String> routeList;
  final List<TrainStopInfo> stopsInfo;
  final int startIndex;
  final int endIndex;
  final RouteSearchResult result;
  final List<CheckedEdge> otherCheckedEdges;
  final bool showCheckedEdges;
  final int? selectedSegmentIndex;
  final double stopGap;
  final double paddingX;
  final void Function(List<({int index, Rect rect})>) onPillBoxesComputed;

  double _stopX(int stopIndex) => paddingX + (stopIndex - startIndex) * stopGap;

  String _shorten(String city) {
    final clean = displayCityName(city);
    return clean.length > 14 ? '${clean.substring(0, 13)}…' : clean;
  }

  void _drawCenteredText(
    Canvas canvas,
    String text,
    Offset center,
    TextStyle style,
  ) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    tp.paint(
      canvas,
      Offset(center.dx - tp.width / 2, center.dy - tp.height / 2),
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    const trackY = 142.0;
    final boxes = <({int index, Rect rect})>[];

    // Base railway line
    final trackPaint = Paint()
      ..color = palette.borderStrong
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(
      Offset(_stopX(startIndex), trackY),
      Offset(_stopX(endIndex), trackY),
      trackPaint,
    );

    // Optional checked / pruned arcs beneath track
    if (showCheckedEdges) {
      for (final edge in otherCheckedEdges) {
        final x1 = _stopX(edge.fromIndex);
        final x2 = _stopX(edge.toIndex);
        final midX = (x1 + x2) / 2;
        final span = math.max(1, edge.toIndex - edge.fromIndex);
        final drop = math.min(110.0, 28.0 + span * 12.0);
        final color = switch (edge.status) {
          EdgeStatus.available => palette.green,
          EdgeStatus.notOnSale => palette.yellow,
          EdgeStatus.error => palette.red,
          EdgeStatus.empty => palette.subtle,
        };
        final path = Path()
          ..moveTo(x1, trackY + 4)
          ..quadraticBezierTo(midX, trackY + drop, x2, trackY + 4);
        canvas.drawPath(
          path,
          Paint()
            ..color = color.withValues(alpha: 0.65)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.6,
        );
      }
    }

    final segPalette = [
      (stroke: palette.ocean, fill: palette.graphPill0, text: palette.frost),
      (stroke: palette.frost, fill: palette.graphPill1, text: palette.teal),
      (stroke: palette.green, fill: palette.graphPill2, text: palette.green),
      (stroke: palette.yellow, fill: palette.graphPill3, text: palette.yellow),
    ];

    // Chosen ticket arcs above track
    for (var idx = 0; idx < result.segments.length; idx++) {
      final seg = result.segments[idx];
      final x1 = _stopX(seg.fromIndex);
      final x2 = _stopX(seg.toIndex);
      final midX = (x1 + x2) / 2;
      final span = math.max(1, seg.toIndex - seg.fromIndex);
      final lift = math.min(108.0, 52.0 + span * 7.0);
      final controlY = trackY - lift;
      final labelY = trackY - lift * 0.56;
      final colors = segPalette[idx % segPalette.length];

      final isSelected = selectedSegmentIndex == idx;
      final isDimmed = selectedSegmentIndex != null && !isSelected;
      final alpha = isDimmed ? 0.32 : 1.0;

      final arc = Path()
        ..moveTo(x1, trackY - 4)
        ..quadraticBezierTo(midX, controlY, x2, trackY - 4);
      canvas.drawPath(
        arc,
        Paint()
          ..color = colors.stroke.withValues(alpha: alpha)
          ..style = PaintingStyle.stroke
          ..strokeWidth = isSelected ? 4.8 : 3.2
          ..strokeCap = StrokeCap.round,
      );

      final seatTotal = seg.totalAvailableSeats;
      final minFare = seg.minAvailableFare;
      final title =
          'T${idx + 1}: $seatTotal seat${seatTotal == 1 ? '' : 's'}'
          '${minFare != null ? ' · ${minFare.round()} TK' : ''}';
      final pillWidth = math.max(122.0, title.length * 6.5 + 18);
      final pillHeight = seg.travelTime != null ? 34.0 : 22.0;
      final pillLeft = math.max(
        6.0,
        math.min(size.width - pillWidth - 6.0, midX - pillWidth / 2),
      );
      final pillTop = labelY - pillHeight / 2 - 4;
      final rect = Rect.fromLTWH(pillLeft, pillTop, pillWidth, pillHeight);
      boxes.add((index: idx, rect: rect));

      final rrect = RRect.fromRectAndRadius(rect, const Radius.circular(9));
      canvas.drawRRect(
        rrect,
        Paint()..color = colors.fill.withValues(alpha: alpha),
      );
      canvas.drawRRect(
        rrect,
        Paint()
          ..color = colors.stroke.withValues(alpha: alpha)
          ..style = PaintingStyle.stroke
          ..strokeWidth = isSelected ? 1.8 : 1.2,
      );

      _drawCenteredText(
        canvas,
        title,
        Offset(rect.center.dx, rect.top + (seg.travelTime != null ? 11 : 11)),
        TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: colors.text.withValues(alpha: alpha),
        ),
      );
      if (seg.travelTime != null) {
        _drawCenteredText(
          canvas,
          seg.travelTime!,
          Offset(rect.center.dx, rect.top + 24),
          TextStyle(
            fontSize: 9.5,
            fontWeight: FontWeight.w500,
            color: colors.text.withValues(alpha: alpha),
          ),
        );
      }
    }

    onPillBoxesComputed(boxes);

    final transferStops = result.pathIndices.length > 2
        ? result.pathIndices.sublist(1, result.pathIndices.length - 1).toSet()
        : <int>{};
    final deadStops = result.deadStopIndices.toSet();

    // Station nodes
    for (var stopIdx = startIndex; stopIdx <= endIndex; stopIdx++) {
      final x = _stopX(stopIdx);
      final isStart = stopIdx == startIndex;
      final isEnd = stopIdx == endIndex;
      final isTransfer = transferStops.contains(stopIdx);
      final isDead = deadStops.contains(stopIdx);
      final isKey = isStart || isEnd || isTransfer;

      final fill = isStart
          ? palette.ocean
          : isEnd
          ? palette.green
          : isTransfer
          ? palette.frost
          : isDead
          ? palette.borderStrong
          : palette.canvas;
      final stroke = isStart
          ? palette.frost
          : isEnd
          ? palette.ink
          : isTransfer
          ? palette.ink
          : palette.subtle;

      final radius = isKey ? 8.5 : 4.5;
      canvas.drawCircle(Offset(x, trackY), radius, Paint()..color = fill);
      canvas.drawCircle(
        Offset(x, trackY),
        radius,
        Paint()
          ..color = stroke
          ..style = PaintingStyle.stroke
          ..strokeWidth = isKey ? 2.2 : 1.4,
      );

      _drawCenteredText(
        canvas,
        _shorten(routeList[stopIdx]),
        Offset(x, trackY + (isKey ? 22 : 19)),
        TextStyle(
          fontSize: isKey ? 11 : 9.5,
          fontWeight: isKey ? FontWeight.w700 : FontWeight.w500,
          color: isKey ? palette.ink : palette.muted,
        ),
      );

      if (isKey && stopIdx < stopsInfo.length) {
        final info = stopsInfo[stopIdx];
        final rawTime = isStart
            ? info.departureTime
            : isEnd
            ? info.arrivalTime
            : info.departureTime ?? info.arrivalTime;
        if (rawTime != null && rawTime.trim().isNotEmpty) {
          final cleanTime = rawTime.replaceAll(
            RegExp(r'\s*BST$', caseSensitive: false),
            '',
          );
          _drawCenteredText(
            canvas,
            cleanTime,
            Offset(x, trackY + 36),
            TextStyle(fontSize: 9.5, color: palette.muted),
          );
        }
      }

      if (isStart || isEnd || isTransfer) {
        final badge = isStart
            ? 'START'
            : isEnd
            ? 'DEST'
            : 'TRANSFER';
        final color = isStart
            ? palette.frost
            : isEnd
            ? palette.green
            : palette.teal;
        _drawCenteredText(
          canvas,
          badge,
          Offset(x, trackY + 49),
          TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: color),
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant _RouteGraphPainter old) {
    return old.palette != palette ||
        old.result != result ||
        old.showCheckedEdges != showCheckedEdges ||
        old.selectedSegmentIndex != selectedSegmentIndex;
  }
}
