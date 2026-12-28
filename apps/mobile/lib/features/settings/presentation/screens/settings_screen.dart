import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/api_constants.dart';
import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/theme/theme_controller.dart';
import '../../../../core/utils/journey_dates.dart';
import '../widgets/theme_picker_grid.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  Future<void> _openUrl(BuildContext context, String rawUrl) async {
    final uri = Uri.tryParse(rawUrl);
    if (uri == null) return;
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && context.mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Unable to open $rawUrl')));
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activeTheme = ref.watch(themeControllerProvider);
    final p = context.palette;
    final openThrough = isoToRailwayDate(maxBookableIsoDate());

    return SingleChildScrollView(
      padding: const EdgeInsets.all(14),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 4,
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.palette,
                                size: 16,
                                color: p.frost,
                              ),
                              const SizedBox(width: 8),
                              Flexible(
                                child: Text(
                                  'APPEARANCE',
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
                            ],
                          ),
                          Text(
                            activeTheme.label,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: p.frost,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      const ThemePickerGrid(),
                    ],
                  ),
                ),
              ).animate().fadeIn(duration: 220.ms).slideY(begin: 0.03, end: 0),
              const SizedBox(height: 12),
              Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              Icon(
                                LucideIcons.calendarClock,
                                size: 15,
                                color: p.frost,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'SYSTEM & BOOKING WINDOW',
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
                            ],
                          ),
                          const SizedBox(height: 10),
                          _SpecRow(
                            label: 'Advance Window',
                            value: 'Open through $openThrough',
                            meta: '10d through Dec 28 · Dec 29–31 freeze · 7d from Jan 01, 2027',
                          ),
                          Divider(color: p.border, height: 18),
                          const _SpecRow(
                            label: 'Search Strategy',
                            value: 'Sequential 1–4 tickets',
                            meta: 'Direct first, dead-end pruning, 1s pacing (2s retry), instant Stop',
                          ),
                          Divider(color: p.border, height: 18),
                          const _SpecRow(
                            label: 'Seat Accounting',
                            value: 'Counter + Online split',
                            meta: '10-minute local SQLite cache · shows Total, Online & Counter',
                          ),
                        ],
                      ),
                    ),
                  )
                  .animate(delay: 60.ms)
                  .fadeIn(duration: 220.ms)
                  .slideY(begin: 0.03, end: 0),
              const SizedBox(height: 12),
              Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  'ABOUT & LINKS',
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
                              const SizedBox(width: 8),
                              Text(
                                'v${ApiConstants.appVersion}',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: p.muted,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              OutlinedButton.icon(
                                onPressed: () =>
                                    _openUrl(context, ApiConstants.githubUrl),
                                icon: const Icon(
                                  LucideIcons.gitBranch,
                                  size: 15,
                                ),
                                label: const Text('GitHub'),
                              ),
                              OutlinedButton.icon(
                                onPressed: () =>
                                    _openUrl(context, ApiConstants.tutorialUrl),
                                icon: Icon(
                                  LucideIcons.circlePlay,
                                  size: 15,
                                  color: p.red,
                                ),
                                label: const Text('Tutorial'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  )
                  .animate(delay: 110.ms)
                  .fadeIn(duration: 220.ms)
                  .slideY(begin: 0.03, end: 0),
            ],
          ),
        ),
      ),
    );
  }
}

class _SpecRow extends StatelessWidget {
  const _SpecRow({
    required this.label,
    required this.value,
    required this.meta,
  });

  final String label;
  final String value;
  final String meta;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Wrap(
      spacing: 12,
      runSpacing: 4,
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label.toUpperCase(),
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.7,
                color: p.subtle,
              ),
            ),
            const SizedBox(height: 2),
            Text(meta, style: TextStyle(fontSize: 11.5, color: p.subtle)),
          ],
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: p.ink,
          ),
        ),
      ],
    );
  }
}
