import 'package:flutter/material.dart';
import '../../core/components/apna_bottom_sheet.dart';
import '../../core/components/apna_confirm_dialog.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';

class CashHandoverSheet extends StatefulWidget {
  const CashHandoverSheet({super.key});

  static Future<void> show(BuildContext context) {
    return ApnaBottomSheet.show(
      context: context,
      title: 'Day-End Cash Handover',
      subtitle: 'Reconcile collected cash and deposit to branch vault',
      child: const CashHandoverSheet(),
    );
  }

  @override
  State<CashHandoverSheet> createState() => _CashHandoverSheetState();
}

class _CashHandoverSheetState extends State<CashHandoverSheet> {
  final Map<int, int> _denominations = {
    500: 0,
    200: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
  };

  int get _calculatedTotal {
    return _denominations.entries.fold(0, (sum, e) => sum + (e.key * e.value));
  }

  void _submitHandover() async {
    final store = FieldDataStore();
    final officer = store.officer;

    final confirmed = await ApnaConfirmDialog.show(
      context: context,
      title: 'Submit Cash to Branch',
      message:
          'Are you sure you want to handover ₹${_calculatedTotal.toStringAsFixed(0)} to ${officer.branch} Cashier / Accountant?',
      confirmText: 'Submit Handover',
      confirmColor: AppColors.primary,
      icon: Icons.account_balance_wallet_rounded,
    );

    if (confirmed == true && mounted) {
      final success = await store.submitCashHandover(
        totalCash: _calculatedTotal.toDouble(),
        denominations: _denominations.map((k, v) => MapEntry(k.toString(), v)),
        remarks: 'Physical cash handover by ${officer.name} (${officer.id})',
      );

      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(success
              ? 'Cash Handover Voucher Generated & Submitted to ${officer.branch} Vault!'
              : 'Cash Handover recorded locally. Please verify network sync.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final officer = FieldDataStore().officer;
    final difference = _calculatedTotal - officer.cashInHand;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Total Cash in Hand comparison card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isDark ? AppColors.darkBackground : AppColors.slate50,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? AppColors.darkBorder : AppColors.slate200,
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'System Cash in Hand',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: isDark ? AppColors.slate400 : AppColors.slate500,
                      ),
                    ),
                    Text(
                      '₹${officer.cashInHand.toStringAsFixed(0)}',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
                Container(
                  height: 32,
                  width: 1,
                  color: isDark ? AppColors.darkBorder : AppColors.slate200,
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      'Counted Total',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: isDark ? AppColors.slate400 : AppColors.slate500,
                      ),
                    ),
                    Text(
                      '₹${_calculatedTotal.toStringAsFixed(0)}',
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: difference == 0 ? AppColors.emerald : AppColors.rose,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Status match indicator
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: (difference == 0 ? AppColors.emerald : AppColors.rose).withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  difference == 0 ? Icons.check_circle_rounded : Icons.info_outline_rounded,
                  size: 15,
                  color: difference == 0 ? AppColors.emerald : AppColors.rose,
                ),
                const SizedBox(width: 6),
                Text(
                  difference == 0
                      ? 'Denominations 100% Match System Records'
                      : 'Discrepancy: ₹${difference.abs()} ${difference > 0 ? "Excess" : "Short"}',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: difference == 0 ? AppColors.emerald : AppColors.rose,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Denomination Counters
          const Text(
            'Currency Denomination Count',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),

          ..._denominations.keys.map((denom) {
            final count = _denominations[denom] ?? 0;
            final subtotal = denom * count;

            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isDark ? AppColors.darkSurface : Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: isDark ? AppColors.darkBorder : AppColors.slate200,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 52,
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.primary.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      '₹$denom',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  IconButton(
                    icon: const Icon(Icons.remove_circle_outline, size: 20),
                    onPressed: count > 0
                        ? () => setState(() => _denominations[denom] = count - 1)
                        : null,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                  ),
                  Container(
                    width: 44,
                    alignment: Alignment.center,
                    child: Text(
                      '$count',
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.add_circle_outline, size: 20),
                    onPressed: () => setState(() => _denominations[denom] = count + 1),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                  ),
                  const Spacer(),
                  Text(
                    '₹$subtotal',
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            );
          }),
          const SizedBox(height: 20),

          // Submit Handover Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton.icon(
              onPressed: _submitHandover,
              icon: const Icon(Icons.check_circle_outline, size: 18),
              label: const Text('Confirm & Submit to Branch Cashier'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
