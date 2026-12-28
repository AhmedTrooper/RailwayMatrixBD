import 'dart:async';

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../data/datasources/seat_cache_database.dart';

class CacheAdvisoryCard extends StatefulWidget {
  const CacheAdvisoryCard({
    super.key,
    this.oldestCacheTimestamp,
    this.canForceRefresh = false,
    this.onForceRefresh,
  });

  final int? oldestCacheTimestamp;
  final bool canForceRefresh;
  final VoidCallback? onForceRefresh;

  @override
  State<CacheAdvisoryCard> createState() => _CacheAdvisoryCardState();
}

class _CacheAdvisoryCardState extends State<CacheAdvisoryCard> {
  Timer? _timer;
  int _nowMs = DateTime.now().millisecondsSinceEpoch;

  @override
  void initState() {
    super.initState();
    _syncTimer();
  }

  @override
  void didUpdateWidget(covariant CacheAdvisoryCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.oldestCacheTimestamp != widget.oldestCacheTimestamp) {
      _nowMs = DateTime.now().millisecondsSinceEpoch;
      _syncTimer();
    }
  }

  void _syncTimer() {
    _timer?.cancel();
    if (widget.oldestCacheTimestamp != null) {
      _timer = Timer.periodic(const Duration(seconds: 15), (_) {
        if (mounted) {
          setState(() => _nowMs = DateTime.now().millisecondsSinceEpoch);
        }
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final ageMs = widget.oldestCacheTimestamp != null
        ? (_nowMs - widget.oldestCacheTimestamp!).clamp(0, 1 << 31)
        : null;
    final isStale5Min = ageMs != null && ageMs >= kRecommendForceRefreshMs;
    final ageMinutes = ageMs != null ? (ageMs ~/ 60000) : null;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isStale5Min ? p.yellow.withValues(alpha: 0.10) : p.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: isStale5Min ? p.yellow.withValues(alpha: 0.42) : p.border,
        ),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final twoCol = constraints.maxWidth >= 680;
          final cacheBlock = _buildCacheSection(
            p,
            isStale5Min: isStale5Min,
            ageMinutes: ageMinutes,
          );
          final dateBlock = _buildDateSection(p);

          if (twoCol) {
            return IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: cacheBlock),
                  VerticalDivider(
                    width: 24,
                    thickness: 1,
                    color: isStale5Min
                        ? p.yellow.withValues(alpha: 0.28)
                        : p.border,
                  ),
                  Expanded(child: dateBlock),
                ],
              ),
            );
          }

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              cacheBlock,
              Divider(
                height: 20,
                color: isStale5Min
                    ? p.yellow.withValues(alpha: 0.28)
                    : p.border,
              ),
              dateBlock,
            ],
          );
        },
      ),
    );
  }

  Widget _buildCacheSection(
    AppThemePalette p, {
    required bool isStale5Min,
    required int? ageMinutes,
  }) {
    final iconColor = isStale5Min ? p.yellow : p.frost;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 22,
              height: 22,
              margin: const EdgeInsets.only(top: 1),
              decoration: BoxDecoration(
                color: (isStale5Min ? p.yellow : p.ocean).withValues(
                  alpha: 0.18,
                ),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: iconColor.withValues(alpha: 0.4)),
              ),
              child: Icon(
                isStale5Min ? LucideIcons.triangleAlert : LucideIcons.info,
                size: 12,
                color: iconColor,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isStale5Min
                        ? 'Force Refresh Recommended (cached ${ageMinutes}m ago)'
                        : '10-Minute Route Cache · Force Refresh Tip',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: isStale5Min ? p.yellow : p.ink,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    isStale5Min
                        ? 'Cached results (kept 10m) are over 5 minutes old. Run 1 Force Refresh for the best live seat accuracy.'
                        : 'Cached results expire after 10 minutes and are accurate most of the time. 1 Force Refresh is recommended if not called in the last 5 minutes.',
                    style: TextStyle(
                      fontSize: 11,
                      height: 1.4,
                      color: isStale5Min ? p.muted : p.subtle,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        if (isStale5Min && widget.onForceRefresh != null) ...[
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: widget.canForceRefresh ? widget.onForceRefresh : null,
              icon: Icon(LucideIcons.refreshCw, size: 13, color: p.yellow),
              label: const Text('Force Refresh'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(0, 32),
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                backgroundColor: p.yellow.withValues(alpha: 0.14),
                foregroundColor: p.yellow,
                side: BorderSide(color: p.yellow.withValues(alpha: 0.45)),
                textStyle: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildDateSection(AppThemePalette p) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 22,
          height: 22,
          margin: const EdgeInsets.only(top: 1),
          decoration: BoxDecoration(
            color: p.yellow.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: p.yellow.withValues(alpha: 0.35)),
          ),
          child: Icon(LucideIcons.calendarClock, size: 12, color: p.yellow),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Verify Date, AM/PM & Journey Portion Before Buying',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: p.yellow,
                ),
              ),
              const SizedBox(height: 3),
              RichText(
                text: TextSpan(
                  style: TextStyle(fontSize: 11, height: 1.4, color: p.subtle),
                  children: [
                    const TextSpan(
                      text: 'Although we keep overnight and split-segment dates logical, always verify the ',
                    ),
                    TextSpan(
                      text: 'exact date, AM/PM time, train number, and From → To portion',
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: p.yellow,
                      ),
                    ),
                    const TextSpan(
                      text: ' on the official site before paying. On late-night trains, a 1-day shift or AM/PM mix-up can book the wrong day or segment.',
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
