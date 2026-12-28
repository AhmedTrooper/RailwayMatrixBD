import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/theme/app_themes.dart';
import '../../../../core/theme/theme_controller.dart';

class ThemePickerGrid extends ConsumerWidget {
  const ThemePickerGrid({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activeId = ref.watch(themeControllerProvider);
    final p = context.palette;

    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 8.0;
        final columns = constraints.maxWidth < 260
            ? 1
            : constraints.maxWidth >= 620
            ? 3
            : 2;
        final cardWidth =
            (constraints.maxWidth - gap * (columns - 1)) / columns;
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: [
            for (final spec in kAppThemeSpecs)
              SizedBox(
                width: cardWidth,
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => ref
                      .read(themeControllerProvider.notifier)
                      .setTheme(spec.id),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 140),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: spec.id == activeId ? p.active : p.surface,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: spec.id == activeId ? p.frost : p.border,
                        width: spec.id == activeId ? 1.3 : 1,
                      ),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                spec.id.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: spec.id == activeId ? p.ink : p.muted,
                                ),
                              ),
                            ),
                            if (spec.id == activeId)
                              Icon(
                                Icons.check_rounded,
                                size: 14,
                                color: p.frost,
                              ),
                          ],
                        ),
                        const SizedBox(height: 3),
                        Text(
                          spec.id.subtitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 10, color: p.subtle),
                        ),
                        const SizedBox(height: 7),
                        Row(
                          children: [
                            for (var i = 0; i < spec.swatches.length; i++) ...[
                              if (i > 0) const SizedBox(width: 5),
                              Container(
                                width: 10,
                                height: 10,
                                decoration: BoxDecoration(
                                  color: spec.swatches[i],
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: Colors.white.withValues(alpha: 0.2),
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}
