import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/constants/station_list.dart';
import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';
import '../../../../core/utils/journey_dates.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../controllers/journey_controller.dart';
import '../controllers/train_controller.dart';
import 'searchable_picker_sheet.dart';

class CorridorDateCard extends ConsumerWidget {
  const CorridorDateCard({super.key});

  static final List<PickerOption> _stationOptions = [
    for (var i = 0; i < kStationList.length; i++)
      PickerOption(
        value: kStationList[i],
        label: displayCityName(kStationList[i]),
        badge: i == 0
            ? 'First'
            : i == kStationList.length - 1
            ? 'Last'
            : null,
      ),
  ];

  Future<void> _pickDate(
    BuildContext context,
    WidgetRef ref,
    String currentIso,
  ) async {
    final today = dhakaTodayDate();
    final initial = parseIsoDateUtc(currentIso);
    final safeInitial = initial.isBefore(today) ? today : initial;
    final picked = await showDatePicker(
      context: context,
      initialDate: safeInitial,
      firstDate: today,
      lastDate: today.add(const Duration(days: 60)),
    );
    if (picked != null) {
      ref.read(journeyControllerProvider.notifier).setJourneyDate(picked);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final journey = ref.watch(journeyControllerProvider);
    final auth = ref.watch(authControllerProvider);
    final train = ref.watch(trainControllerProvider);
    final journeyCtrl = ref.read(journeyControllerProvider.notifier);
    final p = context.palette;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 2),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  'CORRIDOR & DATE',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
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
                onTap: journeyCtrl.swapStations,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 3,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(LucideIcons.arrowUpDown, size: 12, color: p.subtle),
                      const SizedBox(width: 4),
                      Text(
                        'Swap',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: p.subtle,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SearchablePickerField(
                  label: 'Origin Station',
                  placeholder: 'Choose origin',
                  options: _stationOptions,
                  selectedValue: journey.originStation,
                  onSelected: journeyCtrl.setOriginStation,
                ),
                const SizedBox(height: 8),
                SearchablePickerField(
                  label: 'Destination Station',
                  placeholder: 'Choose destination',
                  options: _stationOptions,
                  selectedValue: journey.destinationStation,
                  onSelected: journeyCtrl.setDestinationStation,
                ),
                const SizedBox(height: 8),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final stackVertical = constraints.maxWidth < 290;
                    final dateButton = InkWell(
                      borderRadius: BorderRadius.circular(8),
                      onTap: () =>
                          _pickDate(context, ref, journey.journeyDateIso),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: p.raised,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: p.inputBorder),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    'Journey Date',
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      color: p.muted,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    journey.formattedRailwayDate,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                      color: p.ink,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Icon(
                              LucideIcons.calendar,
                              size: 16,
                              color: p.muted,
                            ),
                          ],
                        ),
                      ),
                    );

                    final findBtn = OutlinedButton.icon(
                      onPressed: auth.isComplete && !train.isTrainListLoading
                          ? () => ref
                                .read(trainControllerProvider.notifier)
                                .findTrains()
                          : null,
                      icon: train.isTrainListLoading
                          ? SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: p.frost,
                              ),
                            )
                          : const Icon(LucideIcons.search, size: 14),
                      label: Text(
                        auth.isComplete ? 'Find Trains' : 'Auth Needed',
                      ),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 48),
                      ),
                    );

                    if (stackVertical) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          dateButton,
                          const SizedBox(height: 8),
                          findBtn,
                        ],
                      );
                    }

                    return Row(
                      children: [
                        Expanded(child: dateButton),
                        const SizedBox(width: 8),
                        findBtn,
                      ],
                    );
                  },
                ),
                if (journey.hasSameStationError) ...[
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: p.yellow.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: p.yellow.withValues(alpha: 0.35),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          LucideIcons.triangleAlert,
                          size: 15,
                          color: p.yellow,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Origin and Destination must be different.',
                            style: TextStyle(fontSize: 12, color: p.yellow),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
