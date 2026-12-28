import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../../core/theme/app_theme_palette.dart';
import '../../../ticket_solver/data/repositories/railway_repository.dart';
import '../controllers/auth_controller.dart';

class SessionScreen extends ConsumerStatefulWidget {
  const SessionScreen({super.key});

  @override
  ConsumerState<SessionScreen> createState() => _SessionScreenState();
}

class _SessionScreenState extends ConsumerState<SessionScreen> {
  late final TextEditingController _tokenCtrl;
  late final TextEditingController _ssdkCtrl;
  late final TextEditingController _uudidCtrl;
  bool _obscureToken = true;
  bool _obscureSsdk = true;
  bool _obscureUudid = true;
  bool _clearingCache = false;

  @override
  void initState() {
    super.initState();
    final auth = ref.read(authControllerProvider);
    _tokenCtrl = TextEditingController(text: auth.token ?? '');
    _ssdkCtrl = TextEditingController(text: auth.ssdk ?? '');
    _uudidCtrl = TextEditingController(text: auth.uudid);
  }

  @override
  void dispose() {
    _tokenCtrl.dispose();
    _ssdkCtrl.dispose();
    _uudidCtrl.dispose();
    super.dispose();
  }

  Future<void> _pasteInto(
    TextEditingController controller,
    void Function(String) onApply,
  ) async {
    try {
      final data = await Clipboard.getData(Clipboard.kTextPlain);
      final text = data?.text;
      if (text != null && text.isNotEmpty) {
        controller.text = text;
        onApply(text);
      }
    } catch (_) {
      // Ignore clipboard permission failures gracefully.
    }
  }

  Future<void> _clearSeatCache() async {
    if (_clearingCache) return;
    setState(() => _clearingCache = true);
    try {
      await ref.read(railwayRepositoryProvider).clearSeatCache();
      if (!mounted) return;
      final p = context.palette;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Row(
            children: [
              Icon(LucideIcons.circleCheck, size: 16, color: p.green),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Seat cache cleared. Next search will fetch live seat counts.',
                  style: TextStyle(color: p.ink, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _clearingCache = false);
    }
  }

  Future<void> _clearCredentials() async {
    await ref.read(authControllerProvider.notifier).clearAll();
    _tokenCtrl.clear();
    _ssdkCtrl.clear();
    _uudidCtrl.clear();
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authControllerProvider);
    final notifier = ref.read(authControllerProvider.notifier);
    final p = context.palette;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(14),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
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
                        runSpacing: 6,
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.keyRound,
                                size: 16,
                                color: p.frost,
                              ),
                              const SizedBox(width: 8),
                              Flexible(
                                child: Text(
                                  'SESSION CREDENTIALS',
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
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: (auth.isComplete ? p.green : p.yellow)
                                  .withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(
                                color: (auth.isComplete ? p.green : p.yellow)
                                    .withValues(alpha: 0.35),
                              ),
                            ),
                            child: Text(
                              auth.isComplete ? 'READY' : 'REQUIRED',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.6,
                                color: auth.isComplete ? p.green : p.yellow,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _CredentialField(
                        label: 'Token',
                        controller: _tokenCtrl,
                        obscure: _obscureToken,
                        onToggleObscure: () =>
                            setState(() => _obscureToken = !_obscureToken),
                        onPaste: () =>
                            _pasteInto(_tokenCtrl, notifier.setToken),
                        onChanged: notifier.setToken,
                      ),
                      const SizedBox(height: 10),
                      _CredentialField(
                        label: 'SSDK (x-device-key)',
                        controller: _ssdkCtrl,
                        obscure: _obscureSsdk,
                        onToggleObscure: () =>
                            setState(() => _obscureSsdk = !_obscureSsdk),
                        onPaste: () => _pasteInto(_ssdkCtrl, notifier.setSsdk),
                        onChanged: notifier.setSsdk,
                      ),
                      const SizedBox(height: 10),
                      _CredentialField(
                        label: 'UUDID (x-device-id)',
                        controller: _uudidCtrl,
                        obscure: _obscureUudid,
                        onToggleObscure: () =>
                            setState(() => _obscureUudid = !_obscureUudid),
                        onPaste: () =>
                            _pasteInto(_uudidCtrl, notifier.setUudid),
                        onChanged: notifier.setUudid,
                      ),
                      if (!auth.isComplete) ...[
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: p.yellow.withValues(alpha: 0.10),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: p.yellow.withValues(alpha: 0.3),
                            ),
                          ),
                          child: Text(
                            'Copy Token, SSDK (x-device-key), and UUDID (x-device-id) '
                            'from eticket.railway.gov.bd after signing in.',
                            style: TextStyle(
                              fontSize: 11.5,
                              height: 1.4,
                              color: p.yellow,
                            ),
                          ),
                        ),
                      ],
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          _StatusChip(label: 'Token', ok: auth.hasToken),
                          _StatusChip(label: 'SSDK', ok: auth.hasSsdk),
                          _StatusChip(label: 'UUDID', ok: auth.hasUudid),
                        ],
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: _clearCredentials,
                        icon: Icon(LucideIcons.trash2, size: 15, color: p.red),
                        label: const Text('Clear Credentials'),
                        style: OutlinedButton.styleFrom(
                          backgroundColor: p.red.withValues(alpha: 0.12),
                          foregroundColor: p.ink,
                          side: BorderSide(color: p.red.withValues(alpha: 0.4)),
                        ),
                      ),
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
                                LucideIcons.database,
                                size: 15,
                                color: p.frost,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'LOCAL SEAT CACHE',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: 0.8,
                                    color: p.subtle,
                                  ),
                                ),
                              ),
                              Text(
                                '10m TTL',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: p.muted,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Cached seat lookups expire automatically after 10 minutes '
                            'to cut API calls while protecting your account.',
                            style: TextStyle(
                              fontSize: 12,
                              height: 1.4,
                              color: p.subtle,
                            ),
                          ),
                          const SizedBox(height: 10),
                          OutlinedButton.icon(
                            onPressed: _clearingCache ? null : _clearSeatCache,
                            icon: _clearingCache
                                ? SizedBox(
                                    width: 14,
                                    height: 14,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: p.frost,
                                    ),
                                  )
                                : const Icon(LucideIcons.database, size: 15),
                            label: const Text('Clear Seat Cache'),
                          ),
                        ],
                      ),
                    ),
                  )
                  .animate(delay: 60.ms)
                  .fadeIn(duration: 220.ms)
                  .slideY(begin: 0.03, end: 0),
            ],
          ),
        ),
      ),
    );
  }
}

class _CredentialField extends StatelessWidget {
  const _CredentialField({
    required this.label,
    required this.controller,
    required this.obscure,
    required this.onToggleObscure,
    required this.onPaste,
    required this.onChanged,
  });

  final String label;
  final TextEditingController controller;
  final bool obscure;
  final VoidCallback onToggleObscure;
  final VoidCallback onPaste;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return TextField(
      controller: controller,
      obscureText: obscure,
      onChanged: onChanged,
      style: TextStyle(fontSize: 13, color: p.ink),
      decoration: InputDecoration(
        labelText: label,
        suffixIcon: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            IconButton(
              tooltip: obscure ? 'Show' : 'Hide',
              onPressed: onToggleObscure,
              icon: Icon(
                obscure ? LucideIcons.eye : LucideIcons.eyeOff,
                size: 16,
                color: p.muted,
              ),
              visualDensity: VisualDensity.compact,
            ),
            IconButton(
              tooltip: 'Paste $label',
              onPressed: onPaste,
              icon: Icon(LucideIcons.clipboardPaste, size: 16, color: p.frost),
              visualDensity: VisualDensity.compact,
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.label, required this.ok});

  final String label;
  final bool ok;

  @override
  Widget build(BuildContext context) {
    final p = context.palette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: p.canvas,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: p.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 7,
            height: 7,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: ok ? p.green : p.borderStrong,
            ),
          ),
          const SizedBox(width: 6),
          Text(label, style: TextStyle(fontSize: 11, color: p.muted)),
        ],
      ),
    );
  }
}
