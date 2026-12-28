import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme_palette.dart';

class AuthStatusBanner extends StatelessWidget {
  const AuthStatusBanner({super.key, required this.onSetupTap});

  final VoidCallback onSetupTap;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: p.yellow.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: p.yellow.withValues(alpha: 0.4)),
      ),
      child: Wrap(
        spacing: 10,
        runSpacing: 8,
        alignment: WrapAlignment.spaceBetween,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.vpn_key_rounded, size: 16, color: p.yellow),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  'Credentials required to query trains.',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    color: p.ink,
                  ),
                ),
              ),
            ],
          ),
          OutlinedButton(
            onPressed: onSetupTap,
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 32),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              backgroundColor: p.yellow.withValues(alpha: 0.16),
              foregroundColor: p.yellow,
              side: BorderSide(color: p.yellow.withValues(alpha: 0.45)),
              textStyle: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
            child: const Text('Setup'),
          ),
        ],
      ),
    );
  }
}
