import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/api_constants.dart';
import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../domain/entities/route_search_models.dart';

class SegmentedTicketList extends StatelessWidget {
  const SegmentedTicketList({
    super.key,
    required this.trainName,
    required this.segments,
    required this.selectedSegmentIndex,
    required this.onSelectSegment,
  });

  final String? trainName;
  final List<RouteSegmentResult> segments;
  final int? selectedSegmentIndex;
  final ValueChanged<int?> onSelectSegment;

  Future<void> _openBuyUrl(
    BuildContext context, {
    required String fromCity,
    required String toCity,
    required String railwayDate,
    required String seatClass,
  }) async {
    final uri = ApiConstants.buildEticketSearchUri(
      fromCity: fromCity,
      toCity: toCity,
      railwayDate: railwayDate,
      seatClass: seatClass,
    );
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open eticket.railway.gov.bd')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final hasOvernightSplit =
        segments.length > 1 &&
        segments
            .skip(1)
            .any(
              (seg) =>
                  seg.boardingDate.compareTo(segments.first.boardingDate) > 0,
            );
    final accentColors = [p.ocean, p.frost, p.green, p.yellow];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(
            color: p.yellow.withValues(alpha: 0.10),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: p.yellow.withValues(alpha: 0.36)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.only(top: 1),
                child: Icon(
                  LucideIcons.calendarClock,
                  size: 14,
                  color: p.yellow,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: RichText(
                  text: TextSpan(
                    style: TextStyle(
                      fontSize: 11.5,
                      height: 1.4,
                      color: p.muted,
                    ),
                    children: [
                      TextSpan(
                        text: hasOvernightSplit
                            ? 'Overnight date split detected: '
                            : 'Before completing payment: ',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: p.yellow,
                        ),
                      ),
                      const TextSpan(
                        text: 'eTicket opens all trains for each pair & date — scroll to ',
                      ),
                      TextSpan(
                        text: trainName ?? 'your chosen train',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: p.frost,
                        ),
                      ),
                      const TextSpan(text: ' and verify the exact '),
                      TextSpan(
                        text: 'journey date, AM/PM departure, and From → To portion',
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: p.yellow,
                        ),
                      ),
                      const TextSpan(text: '.'),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        for (var index = 0; index < segments.length; index++) ...[
          if (index > 0) const SizedBox(height: 10),
          _buildSegmentCard(
                context,
                p,
                segments[index],
                index,
                accentColors[index % accentColors.length],
              )
              .animate(delay: (index * 50).ms)
              .fadeIn(duration: 200.ms)
              .slideY(begin: 0.03, end: 0),
        ],
      ],
    );
  }

  Widget _buildSegmentCard(
    BuildContext context,
    AppThemePalette p,
    RouteSegmentResult seg,
    int index,
    Color accent,
  ) {
    final isSelected = selectedSegmentIndex == index;
    final isDimmed = selectedSegmentIndex != null && !isSelected;
    final apiDate = isoToRailwayDate(seg.boardingDate);
    final isNextDay =
        index > 0 &&
        seg.boardingDate.compareTo(segments.first.boardingDate) > 0;
    final visibleSeats = seg.availableSeatsSorted;

    return AnimatedOpacity(
      duration: const Duration(milliseconds: 180),
      opacity: isDimmed ? 0.52 : 1,
      child: Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: p.surface,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: isSelected ? p.frost : p.border,
            width: isSelected ? 1.4 : 1,
          ),
        ),
        child: Container(
          decoration: BoxDecoration(
            border: Border(left: BorderSide(color: accent, width: 3.5)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              InkWell(
                onTap: () => onSelectSegment(index),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: p.chrome.withValues(alpha: 0.6),
                    border: Border(bottom: BorderSide(color: p.border)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: 0.18),
                              borderRadius: BorderRadius.circular(5),
                              border: Border.all(
                                color: accent.withValues(alpha: 0.45),
                              ),
                            ),
                            child: Text(
                              'Ticket #${index + 1}',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                color: accent == p.ocean ? p.frost : accent,
                              ),
                            ),
                          ),
                          Text(
                            '${displayCityName(seg.fromCity)} → ${displayCityName(seg.toCity)}',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: p.ink,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 5,
                        children: [
                          if (trainName != null && trainName!.isNotEmpty)
                            _MetaPill(
                              icon: LucideIcons.trainFront,
                              label: trainName!,
                              bg: p.ocean.withValues(alpha: 0.22),
                              border: p.frost.withValues(alpha: 0.35),
                              fg: p.frost,
                            ),
                          _MetaPill(
                            label: apiDate,
                            bg: p.raised,
                            border: p.borderStrong,
                            fg: p.muted,
                          ),
                          if (isNextDay)
                            _MetaPill(
                              label: 'Next Day',
                              bg: p.yellow.withValues(alpha: 0.16),
                              border: p.yellow.withValues(alpha: 0.4),
                              fg: p.yellow,
                            ),
                          if (seg.travelTime != null &&
                              seg.travelTime!.isNotEmpty)
                            _MetaPill(
                              label: seg.travelTime!,
                              bg: p.raised,
                              border: p.borderStrong,
                              fg: p.muted,
                            ),
                          _MetaPill(
                            label: seg.fromCache ? 'Cached' : 'Live',
                            bg: (seg.fromCache ? p.yellow : p.green).withValues(
                              alpha: 0.15,
                            ),
                            border: (seg.fromCache ? p.yellow : p.green)
                                .withValues(alpha: 0.38),
                            fg: seg.fromCache ? p.yellow : p.green,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (seg.departureDateTime != null ||
                        seg.arrivalDateTime != null) ...[
                      Text(
                        '${seg.departureDateTime ?? '?'} → ${seg.arrivalDateTime ?? '?'}',
                        style: TextStyle(fontSize: 11.5, color: p.muted),
                      ),
                      const SizedBox(height: 8),
                    ],
                    LayoutBuilder(
                      builder: (context, constraints) {
                        const gap = 8.0;
                        final cols = constraints.maxWidth >= 720
                            ? 4
                            : constraints.maxWidth >= 500
                            ? 3
                            : constraints.maxWidth >= 320
                            ? 2
                            : 1;
                        final cardWidth =
                            (constraints.maxWidth - gap * (cols - 1)) / cols;
                        return Wrap(
                          spacing: gap,
                          runSpacing: gap,
                          children: [
                            for (final seat in visibleSeats)
                              SizedBox(
                                width: cardWidth,
                                child: Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: p.canvas,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: p.border),
                                  ),
                                  child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              seat.type,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                fontSize: 12.5,
                                                fontWeight: FontWeight.w700,
                                                color: p.ink,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 6),
                                          Text(
                                            '${seat.totalFare.round()} TK',
                                            style: TextStyle(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w700,
                                              color: p.frost,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 6),
                                      Wrap(
                                        spacing: 4,
                                        runSpacing: 4,
                                        children: [
                                          _CountChip(
                                            text: 'Total: ${seat.totalSeats}',
                                            fg: p.green,
                                            bg: p.green.withValues(alpha: 0.14),
                                            border: p.green.withValues(
                                              alpha: 0.35,
                                            ),
                                          ),
                                          _CountChip(
                                            text:
                                                'Online: ${seat.seatCounts.online}',
                                            fg: p.frost,
                                            bg: p.ocean.withValues(alpha: 0.22),
                                            border: p.ice.withValues(
                                              alpha: 0.35,
                                            ),
                                          ),
                                          _CountChip(
                                            text:
                                                'Counter: ${seat.seatCounts.offline}',
                                            fg: p.muted,
                                            bg: p.raised,
                                            border: p.border,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 10),
                                      FilledButton.icon(
                                        onPressed: () => _openBuyUrl(
                                          context,
                                          fromCity: seg.fromCity,
                                          toCity: seg.toCity,
                                          railwayDate: apiDate,
                                          seatClass: seat.type,
                                        ),
                                        icon: const Icon(
                                          LucideIcons.externalLink,
                                          size: 13,
                                        ),
                                        label: const Text('Buy'),
                                        style: FilledButton.styleFrom(
                                          minimumSize: const Size(0, 32),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 4,
                                          ),
                                          textStyle: const TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MetaPill extends StatelessWidget {
  const _MetaPill({
    required this.label,
    required this.bg,
    required this.border,
    required this.fg,
    this.icon,
  });

  final IconData? icon;
  final String label;
  final Color bg;
  final Color border;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 11, color: fg),
            const SizedBox(width: 4),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 10.5,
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

class _CountChip extends StatelessWidget {
  const _CountChip({
    required this.text,
    required this.fg,
    required this.bg,
    required this.border,
  });

  final String text;
  final Color fg;
  final Color bg;
  final Color border;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: border),
      ),
      child: Text(
        text,
        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: fg),
      ),
    );
  }
}
