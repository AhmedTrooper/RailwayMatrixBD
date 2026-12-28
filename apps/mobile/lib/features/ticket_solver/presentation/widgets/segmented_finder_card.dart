import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../../domain/entities/route_search_models.dart';
import '../controllers/journey_controller.dart';
import '../controllers/route_search_controller.dart';
import '../controllers/train_controller.dart';
import 'cache_advisory_card.dart';
import 'route_graph_canvas.dart';
import 'searchable_picker_sheet.dart';
import 'segmented_ticket_list.dart';

class SegmentedFinderCard extends ConsumerWidget {
  const SegmentedFinderCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = context.palette;
    final auth = ref.watch(authControllerProvider);
    final journey = ref.watch(journeyControllerProvider);
    final train = ref.watch(trainControllerProvider);
    final search = ref.watch(routeSearchControllerProvider);
    final searchCtrl = ref.read(routeSearchControllerProvider.notifier);

    final routeList = train.routeList;
    final stopsInfo = train.routeInfo?.stops ?? const [];
    final hasMatchingRoute = train.hasMatchingRoute(journey.journeyDateIso);

    final startIndex = search.startStation != null
        ? routeList.indexWhere(
            (c) => normalizeCity(c) == normalizeCity(search.startStation!),
          )
        : -1;
    final endIndex = search.endStation != null
        ? routeList.indexWhere(
            (c) => normalizeCity(c) == normalizeCity(search.endStation!),
          )
        : -1;

    final startOptions = <PickerOption>[
      for (var i = 0; i < routeList.length - 1; i++)
        PickerOption(
          value: routeList[i],
          label: displayCityName(routeList[i]),
          subtitle: i < stopsInfo.length && stopsInfo[i].departureTime != null
              ? 'Departs ${stopsInfo[i].departureTime}'
              : null,
          badge: i == 0
              ? 'Start'
              : i == routeList.length - 2
              ? 'Last boarding'
              : null,
        ),
    ];

    final endOptions = <PickerOption>[
      if (startIndex >= 0)
        for (var i = startIndex + 1; i < routeList.length; i++)
          PickerOption(
            value: routeList[i],
            label: displayCityName(routeList[i]),
            subtitle: i < stopsInfo.length && stopsInfo[i].arrivalTime != null
                ? 'Arrives ${stopsInfo[i].arrivalTime}'
                : null,
            badge: i == routeList.length - 1
                ? 'End'
                : i == startIndex + 1
                ? 'Next stop'
                : null,
          ),
    ];

    String? effectiveParentDate;
    if (hasMatchingRoute && startIndex >= 0) {
      final computed = expectedParentDepartureDate(
        journey.journeyDateIso,
        train.stopDayOffsets,
        startIndex,
      );
      final key =
          '${train.userTrainModel!.trim()}|${normalizeCity(routeList[startIndex])}|${journey.journeyDateIso}';
      effectiveParentDate = train.discoveredParentDates[key] ?? computed;
    }

    final isConfirmedInTrainList =
        train.userTrainName != null &&
        train.userTrainList.contains(train.userTrainName);
    final isOffDay =
        effectiveParentDate != null &&
        !isConfirmedInTrainList &&
        isParentDateOffDay(effectiveParentDate, train.routeInfo?.days);

    final canSearch =
        auth.isComplete &&
        hasMatchingRoute &&
        !search.isSearching &&
        startIndex >= 0 &&
        endIndex > startIndex;

    final result = search.result;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: p.chrome.withValues(alpha: 0.65),
                  border: Border(bottom: BorderSide(color: p.border)),
                ),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.ticket, size: 15, color: p.frost),
                        const SizedBox(width: 7),
                        Flexible(
                          child: Text(
                            'Segmented Ticket Finder',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: p.ink,
                            ),
                          ),
                        ),
                      ],
                    ),
                    Text(
                      'Max 4 tickets · Sequential · 10m cache',
                      style: TextStyle(fontSize: 11, color: p.subtle),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    LayoutBuilder(
                      builder: (context, constraints) {
                        final sideBySide = constraints.maxWidth >= 480;
                        final startPicker = SearchablePickerField(
                          label: 'Starting Station',
                          placeholder: 'Choose boarding stop',
                          options: startOptions,
                          selectedValue: search.startStation,
                          enabled:
                              !search.isSearching && startOptions.isNotEmpty,
                          onSelected: searchCtrl.setStartStation,
                        );
                        final endPicker = SearchablePickerField(
                          label: 'Destination Station',
                          placeholder: startIndex < 0
                              ? 'Select starting station first'
                              : 'Choose destination stop',
                          options: endOptions,
                          selectedValue: search.endStation,
                          enabled:
                              !search.isSearching &&
                              startIndex >= 0 &&
                              endOptions.isNotEmpty,
                          onSelected: searchCtrl.setEndStation,
                        );

                        if (sideBySide) {
                          return Row(
                            children: [
                              Expanded(child: startPicker),
                              const SizedBox(width: 10),
                              Expanded(child: endPicker),
                            ],
                          );
                        }
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            startPicker,
                            const SizedBox(height: 8),
                            endPicker,
                          ],
                        );
                      },
                    ),
                    if (isOffDay) ...[
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: p.yellow.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: p.yellow.withValues(alpha: 0.4),
                          ),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(
                              LucideIcons.triangleAlert,
                              size: 15,
                              color: p.yellow,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                '${train.userTrainName ?? 'This train'} normally does not run on '
                                '${getWeekdayShort(effectiveParentDate)} '
                                '(${isoToRailwayDate(effectiveParentDate)} — off day).',
                                style: TextStyle(fontSize: 12, color: p.yellow),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        FilledButton.icon(
                          onPressed: canSearch
                              ? () => searchCtrl.startSearch()
                              : null,
                          icon: const Icon(LucideIcons.search, size: 15),
                          label: const Text('Search Tickets'),
                        ),
                        OutlinedButton.icon(
                          onPressed: canSearch
                              ? () => searchCtrl.startSearch(forceRefresh: true)
                              : null,
                          icon: const Icon(LucideIcons.refreshCw, size: 14),
                          label: const Text('Force Refresh'),
                        ),
                        if (search.isSearching)
                          FilledButton.icon(
                            onPressed: searchCtrl.stopSearch,
                            icon: const Icon(LucideIcons.square, size: 13),
                            label: const Text('Stop'),
                            style: FilledButton.styleFrom(
                              backgroundColor: p.red,
                              foregroundColor: p.ink,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        CacheAdvisoryCard(
          oldestCacheTimestamp:
              !search.isSearching && result != null && result.cacheHits > 0
              ? result.oldestCacheTimestamp
              : null,
          canForceRefresh: canSearch,
          onForceRefresh: () => searchCtrl.startSearch(forceRefresh: true),
        ),
        if (search.isSearching && search.progress != null) ...[
          const SizedBox(height: 12),
          Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: p.ocean.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: p.frost.withValues(alpha: 0.38)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        SizedBox(
                          width: 15,
                          height: 15,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: p.frost,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Phase ${search.progress!.phase}/${search.progress!.maxPhases} — '
                            '${search.progress!.message}',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: p.frost,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 12,
                      runSpacing: 4,
                      children: [
                        Text(
                          'API calls: ${search.progress!.apiCalls}',
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                        Text(
                          'Cache hits: ${search.progress!.cacheHits}',
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                        Text(
                          'Pruned: ${search.progress!.deadStopCount}',
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                        Text(
                          '1s pacing / 2s retry',
                          style: TextStyle(fontSize: 11, color: p.subtle),
                        ),
                      ],
                    ),
                  ],
                ),
              )
              .animate(onPlay: (ctrl) => ctrl.repeat(reverse: true))
              .shimmer(
                duration: 1800.ms,
                color: p.frost.withValues(alpha: 0.08),
              ),
        ],
        if (!search.isSearching && result != null) ...[
          const SizedBox(height: 12),
          if (result.status == SearchOutcomeStatus.stopped)
            _NoticeBox(
              color: p.yellow,
              icon: LucideIcons.circlePause,
              text: 'Search stopped. Graph hidden to avoid showing incomplete results.',
            )
          else if (result.status == SearchOutcomeStatus.authError ||
              result.status == SearchOutcomeStatus.rateLimited)
            _NoticeBox(
              color: p.red,
              icon: LucideIcons.shieldAlert,
              text:
                  result.errorMessage ??
                  'Search stopped immediately to protect your account.',
            )
          else if (result.status == SearchOutcomeStatus.notFound)
            _NoticeBox(
              color: p.yellow,
              icon: LucideIcons.ticketX,
              text:
                  'No available route found within max 4 tickets '
                  '(${result.apiCalls} API call(s), ${result.cacheHits} cache hit(s)).'
                  '${result.notOnSaleStops.isNotEmpty ? ' Some overnight stops open on ${result.notOnSaleStops.first.opensOn}.' : ''}',
            )
          else if (result.status == SearchOutcomeStatus.found &&
              result.segments.isNotEmpty &&
              startIndex >= 0 &&
              endIndex > startIndex) ...[
            RouteGraphCanvas(
              routeList: routeList,
              stopsInfo: stopsInfo,
              startIndex: startIndex,
              endIndex: endIndex,
              result: result,
              selectedSegmentIndex: search.selectedSegmentIndex,
              onSelectSegment: searchCtrl.toggleSelectedSegment,
            ),
            const SizedBox(height: 12),
            SegmentedTicketList(
              trainName: train.userTrainName,
              segments: result.segments,
              selectedSegmentIndex: search.selectedSegmentIndex,
              onSelectSegment: searchCtrl.toggleSelectedSegment,
            ),
          ],
        ],
      ],
    );
  }
}

class _NoticeBox extends StatelessWidget {
  const _NoticeBox({
    required this.color,
    required this.icon,
    required this.text,
  });

  final Color color;
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: color),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: TextStyle(fontSize: 12, height: 1.4, color: color),
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 180.ms);
  }
}
