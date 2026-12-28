import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../controllers/train_controller.dart';

class AvailableTrainsList extends ConsumerWidget {
  const AvailableTrainsList({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final train = ref.watch(trainControllerProvider);
    final p = context.palette;

    if (train.isTrainListLoading) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              SizedBox(
                width: 16,
                height: 16,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: p.frost,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Finding trains on corridor...',
                  style: TextStyle(fontSize: 12.5, color: p.muted),
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (train.hasSearchedTrains && train.userTrainList.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: p.yellow.withValues(alpha: 0.10),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: p.yellow.withValues(alpha: 0.35)),
        ),
        child: Row(
          children: [
            Icon(LucideIcons.info, size: 16, color: p.yellow),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'No trains found for this corridor and date.',
                style: TextStyle(fontSize: 12, color: p.yellow),
              ),
            ),
          ],
        ),
      );
    }

    if (train.userTrainList.isEmpty) return const SizedBox.shrink();

    final list = train.userTrainList;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: p.chrome.withValues(alpha: 0.7),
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
                    Icon(LucideIcons.trainFront, size: 13, color: p.frost),
                    const SizedBox(width: 6),
                    Text(
                      'Available Trains (${list.length})',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: p.ink,
                      ),
                    ),
                  ],
                ),
                Text(
                  'Tap to select',
                  style: TextStyle(fontSize: 10.5, color: p.subtle),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: p.chrome.withValues(alpha: 0.5),
              border: Border(bottom: BorderSide(color: p.border)),
            ),
            child: Text(
              '▲ START OF TRAINS',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.7,
                color: p.subtle,
              ),
            ),
          ),
          ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 220),
            child: ListView.builder(
              shrinkWrap: true,
              padding: const EdgeInsets.all(6),
              itemCount: list.length,
              itemBuilder: (context, index) {
                final name = list[index];
                final isSelected = train.userTrainName == name;
                final isFirst = index == 0;
                final isLast = index == list.length - 1;
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(6),
                    onTap: () => ref
                        .read(trainControllerProvider.notifier)
                        .selectDiscoveredTrain(name),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 140),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: isSelected
                            ? p.ocean.withValues(alpha: 0.28)
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(6),
                        border: isSelected
                            ? Border.all(color: p.frost.withValues(alpha: 0.45))
                            : null,
                      ),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 20,
                            child: Text(
                              '${index + 1}.',
                              style: TextStyle(fontSize: 11, color: p.subtle),
                            ),
                          ),
                          Expanded(
                            child: Text(
                              name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: isSelected
                                    ? FontWeight.w600
                                    : FontWeight.w500,
                                color: p.ink,
                              ),
                            ),
                          ),
                          if (isFirst)
                            _Tag(label: 'FIRST', palette: p)
                          else if (isLast && list.length > 1)
                            _Tag(label: 'LAST', palette: p),
                          if (isSelected) ...[
                            const SizedBox(width: 6),
                            Icon(LucideIcons.check, size: 14, color: p.frost),
                          ],
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: p.chrome.withValues(alpha: 0.5),
              border: Border(top: BorderSide(color: p.border)),
            ),
            child: Text(
              '▼ END OF TRAINS',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.7,
                color: p.subtle,
              ),
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 200.ms).slideY(begin: 0.03, end: 0);
  }
}

class _Tag extends StatelessWidget {
  const _Tag({required this.label, required this.palette});

  final String label;
  final AppThemePalette palette;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(left: 6),
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
      decoration: BoxDecoration(
        color: palette.hover,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: palette.borderStrong),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w700,
          color: palette.muted,
        ),
      ),
    );
  }
}
