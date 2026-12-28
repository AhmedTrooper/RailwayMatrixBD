import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/constants/train_list.dart';
import '../../../../core/theme/app_theme_palette.dart';
import '../../../auth/presentation/controllers/auth_controller.dart';
import '../controllers/journey_controller.dart';
import '../controllers/train_controller.dart';
import 'searchable_picker_sheet.dart';

class TrainSelectionCard extends ConsumerWidget {
  const TrainSelectionCard({super.key});

  static final List<PickerOption> _trainOptions = [
    for (var i = 0; i < kTrainList.length; i++)
      PickerOption(
        value: kTrainList[i],
        label: kTrainList[i],
        badge: i == 0
            ? 'First'
            : i == kTrainList.length - 1
            ? 'Last'
            : null,
      ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    final journey = ref.watch(journeyControllerProvider);
    final train = ref.watch(trainControllerProvider);
    final trainCtrl = ref.read(trainControllerProvider.notifier);
    final hasMatchingRoute = train.hasMatchingRoute(journey.journeyDateIso);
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
                  'TRAIN & ROUTE',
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
              Text(
                'Or pick directly',
                style: TextStyle(fontSize: 10.5, color: p.subtle),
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
                  label: 'Select Train',
                  placeholder: 'Search train name or number',
                  options: _trainOptions,
                  selectedValue: train.userTrainName,
                  onSelected: trainCtrl.selectManualTrain,
                ),
                const SizedBox(height: 8),
                if (train.userTrainName == null)
                  Text(
                    'Select a train above or from Find Trains to load its stop list.',
                    style: TextStyle(fontSize: 11.5, color: p.subtle),
                  )
                else if (!hasMatchingRoute)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: p.ocean.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: p.frost.withValues(alpha: 0.35),
                      ),
                    ),
                    child: RichText(
                      text: TextSpan(
                        style: TextStyle(
                          fontSize: 11.5,
                          height: 1.4,
                          color: p.muted,
                        ),
                        children: [
                          TextSpan(
                            text: 'Next step: ',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: p.frost,
                            ),
                          ),
                          const TextSpan(text: 'Tap '),
                          TextSpan(
                            text: 'Load Train Route',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: p.ink,
                            ),
                          ),
                          const TextSpan(text: ' for '),
                          TextSpan(
                            text: '${train.userTrainName}.',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: p.frost,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ).animate().fadeIn(duration: 180.ms),
                const SizedBox(height: 10),
                FilledButton.icon(
                  onPressed: auth.isComplete && !train.isRouteLoading
                      ? trainCtrl.loadTrainRoute
                      : null,
                  icon: train.isRouteLoading
                      ? SizedBox(
                          width: 15,
                          height: 15,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: p.btnInk,
                          ),
                        )
                      : const Icon(LucideIcons.route, size: 15),
                  label: Text(
                    !auth.isComplete
                        ? 'Credentials Required'
                        : hasMatchingRoute
                        ? 'Reload Train Route'
                        : 'Load Train Route',
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
