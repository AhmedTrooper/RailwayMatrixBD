import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../../core/utils/city_normalizer.dart';

class PickerOption {
  const PickerOption({
    required this.value,
    required this.label,
    this.subtitle,
    this.badge,
  });

  final String value;
  final String label;
  final String? subtitle;
  final String? badge;
}

/// Tactile searchable picker field that opens a fast virtualized bottom sheet
/// with explicit `▲ START` / `▼ END` boundaries and space/underscore-tolerant search.
class SearchablePickerField extends StatelessWidget {
  const SearchablePickerField({
    super.key,
    required this.label,
    required this.placeholder,
    required this.options,
    required this.selectedValue,
    required this.onSelected,
    this.enabled = true,
    this.prefixIcon,
  });

  final String label;
  final String placeholder;
  final List<PickerOption> options;
  final String? selectedValue;
  final ValueChanged<String?> onSelected;
  final bool enabled;
  final IconData? prefixIcon;

  Future<void> _openSheet(BuildContext context) async {
    if (!enabled || options.isEmpty) return;
    final picked = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => _SearchablePickerSheet(
        title: label,
        options: options,
        selectedValue: selectedValue,
      ),
    );
    if (picked != null) {
      onSelected(picked);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final hasSelection = selectedValue != null && selectedValue!.isNotEmpty;
    final selectedLabel = hasSelection
        ? options
                  .where((o) => o.value == selectedValue)
                  .map((o) => o.label)
                  .firstOrNull ??
              displayCityName(selectedValue!)
        : null;

    return InkWell(
      onTap: enabled ? () => _openSheet(context) : null,
      borderRadius: BorderRadius.circular(8),
      child: Opacity(
        opacity: enabled ? 1 : 0.55,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: p.raised,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: p.inputBorder),
          ),
          child: Row(
            children: [
              if (prefixIcon != null) ...[
                Icon(prefixIcon, size: 15, color: p.frost),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 10.5, color: p.muted),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      selectedLabel ?? placeholder,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: hasSelection
                            ? FontWeight.w600
                            : FontWeight.w400,
                        color: hasSelection ? p.ink : p.subtle,
                      ),
                    ),
                  ],
                ),
              ),
              if (hasSelection && enabled)
                InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => onSelected(null),
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: Icon(LucideIcons.x, size: 14, color: p.muted),
                  ),
                ),
              const SizedBox(width: 2),
              Icon(LucideIcons.chevronDown, size: 16, color: p.muted),
            ],
          ),
        ),
      ),
    );
  }
}

class _SearchablePickerSheet extends StatefulWidget {
  const _SearchablePickerSheet({
    required this.title,
    required this.options,
    required this.selectedValue,
  });

  final String title;
  final List<PickerOption> options;
  final String? selectedValue;

  @override
  State<_SearchablePickerSheet> createState() => _SearchablePickerSheetState();
}

class _SearchablePickerSheetState extends State<_SearchablePickerSheet> {
  final TextEditingController _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    final filtered = widget.options
        .where(
          (o) =>
              matchesSearchQuery(o.label, _query) ||
              matchesSearchQuery(o.value, _query),
        )
        .toList(growable: false);
    final maxHeight = MediaQuery.sizeOf(context).height * 0.78;

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: maxHeight),
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 8, 8),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      widget.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: p.ink,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.of(context).pop(),
                    icon: Icon(LucideIcons.x, size: 18, color: p.muted),
                    visualDensity: VisualDensity.compact,
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              child: TextField(
                controller: _searchCtrl,
                autofocus: false,
                onChanged: (v) => setState(() => _query = v),
                style: TextStyle(fontSize: 13, color: p.ink),
                decoration: InputDecoration(
                  hintText: 'Search ${widget.title.toLowerCase()}...',
                  prefixIcon: Icon(
                    LucideIcons.search,
                    size: 15,
                    color: p.muted,
                  ),
                  suffixIcon: _query.isNotEmpty
                      ? IconButton(
                          onPressed: () {
                            _searchCtrl.clear();
                            setState(() => _query = '');
                          },
                          icon: Icon(LucideIcons.x, size: 15, color: p.muted),
                        )
                      : null,
                ),
              ),
            ),
            const SizedBox(height: 10),
            Divider(color: p.border, height: 1),
            Flexible(
              child: filtered.isEmpty
                  ? Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text(
                        'No matching options.',
                        style: TextStyle(fontSize: 13, color: p.subtle),
                      ),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 6,
                      ),
                      itemCount: filtered.length + 2,
                      itemBuilder: (context, index) {
                        if (index == 0) {
                          return Container(
                            padding: const EdgeInsets.fromLTRB(8, 4, 8, 8),
                            margin: const EdgeInsets.only(bottom: 8),
                            decoration: BoxDecoration(
                              border: Border(
                                bottom: BorderSide(color: p.border),
                              ),
                            ),
                            child: Text(
                              '▲ START (${filtered.length})',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.7,
                                color: p.subtle,
                              ),
                            ),
                          );
                        }
                        if (index == filtered.length + 1) {
                          return Container(
                            padding: const EdgeInsets.fromLTRB(8, 8, 8, 4),
                            margin: const EdgeInsets.only(top: 8),
                            decoration: BoxDecoration(
                              border: Border(top: BorderSide(color: p.border)),
                            ),
                            child: Text(
                              '▼ END',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.7,
                                color: p.subtle,
                              ),
                            ),
                          );
                        }
                        final opt = filtered[index - 1];
                        final isSelected = opt.value == widget.selectedValue;
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 2),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: () => Navigator.of(context).pop(opt.value),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 10,
                              ),
                              decoration: BoxDecoration(
                                color: isSelected
                                    ? p.active
                                    : Colors.transparent,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          opt.label,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 13,
                                            fontWeight: isSelected
                                                ? FontWeight.w600
                                                : FontWeight.w500,
                                            color: isSelected ? p.frost : p.ink,
                                          ),
                                        ),
                                        if (opt.subtitle != null) ...[
                                          const SizedBox(height: 2),
                                          Text(
                                            opt.subtitle!,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              fontSize: 11,
                                              color: p.subtle,
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                  if (opt.badge != null) ...[
                                    const SizedBox(width: 8),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: p.hover,
                                        borderRadius: BorderRadius.circular(4),
                                        border: Border.all(
                                          color: p.borderStrong,
                                        ),
                                      ),
                                      child: Text(
                                        opt.badge!,
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                          color: p.muted,
                                        ),
                                      ),
                                    ),
                                  ],
                                  if (isSelected) ...[
                                    const SizedBox(width: 8),
                                    Icon(
                                      LucideIcons.check,
                                      size: 15,
                                      color: p.frost,
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
