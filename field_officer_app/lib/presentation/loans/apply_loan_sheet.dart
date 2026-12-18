import 'package:flutter/material.dart';
import '../../core/components/apna_bottom_sheet.dart';
import '../../core/components/apna_confirm_dialog.dart';
import '../../core/components/apna_text_field.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../../data/models/field_models.dart';

class ApplyLoanSheet extends StatefulWidget {
  final DueCustomer customer;

  const ApplyLoanSheet({super.key, required this.customer});

  static Future<void> show(BuildContext context, DueCustomer customer) {
    return ApnaBottomSheet.show(
      context: context,
      title: 'Apply New Loan',
      subtitle: '${customer.customerName} • ${customer.centerName}',
      child: ApplyLoanSheet(customer: customer),
    );
  }

  @override
  State<ApplyLoanSheet> createState() => _ApplyLoanSheetState();
}

class _ApplyLoanSheetState extends State<ApplyLoanSheet> {
  final _amountController = TextEditingController(text: '30000');
  final _purposeController = TextEditingController(text: 'Small business inventory & stock');
  String _selectedProduct = 'Mahila Samriddhi Microloan';
  String _frequency = 'WEEKLY';
  int _tenureMonths = 12;
  bool _isSubmitting = false;

  @override
  void dispose() {
    _amountController.dispose();
    _purposeController.dispose();
    super.dispose();
  }

  double get _amount => double.tryParse(_amountController.text.trim()) ?? 0;

  double get _estimatedEmi {
    if (_amount <= 0) return 0;
    // 24% flat annual interest
    final totalPayable = _amount + (_amount * 0.24);
    if (_frequency == 'WEEKLY') {
      return totalPayable / 50; // ~50 weeks
    } else if (_frequency == 'HALF_MONTHLY') {
      return totalPayable / 24;
    } else {
      return totalPayable / _tenureMonths;
    }
  }

  Future<void> _submitApplication() async {
    if (_amount < 5000 || _amount > 100000) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Requested amount must be between ₹5,000 and ₹1,00,000'),
          backgroundColor: AppColors.destructive,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    final confirmed = await ApnaConfirmDialog.show(
      context: context,
      title: 'Confirm Loan Submission',
      message:
          'Submit loan application for ₹${_amount.toStringAsFixed(0)} on behalf of ${widget.customer.customerName} for Branch Manager review?',
      confirmText: 'Submit to BM',
      confirmColor: AppColors.primary,
      icon: Icons.assignment_turned_in_rounded,
    );

    if (confirmed == true && mounted) {
      setState(() => _isSubmitting = true);

      final store = FieldDataStore();
      final success = await store.applyLoan(
        LoanApplicationInput(
          customerId: widget.customer.customerId,
          customerName: widget.customer.customerName,
          requestedAmount: _amount,
          tenureMonths: _tenureMonths,
          frequency: _frequency,
          purpose: _purposeController.text.trim(),
          loanProduct: _selectedProduct,
        ),
      );

      if (!mounted) return;
      setState(() => _isSubmitting = false);

      Navigator.of(context).pop();

      if (success) {
        showDialog(
          context: context,
          builder: (ctx) => AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            title: Row(
              children: const [
                Icon(Icons.check_circle_rounded, color: AppColors.emerald, size: 28),
                SizedBox(width: 10),
                Text('Application Submitted!', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              ],
            ),
            content: Text(
              'Loan application for ₹${_amount.toStringAsFixed(0)} for ${widget.customer.customerName} has been submitted to ${store.officer.branch} Manager for approval.',
              style: const TextStyle(fontSize: 13.5, height: 1.4),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('OK', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Failed to submit application. Please check server connection.'),
            backgroundColor: AppColors.destructive,
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Customer banner
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: isDark ? AppColors.darkBackground : AppColors.slate50,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: isDark ? AppColors.darkBorder : AppColors.slate200),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 20,
                  backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                  child: Text(
                    widget.customer.customerName.isNotEmpty
                        ? widget.customer.customerName.substring(0, 1)
                        : 'B',
                    style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.primary),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.customer.customerName,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                      ),
                      Text(
                        '${widget.customer.centerName} • ${widget.customer.phone}',
                        style: TextStyle(fontSize: 11.5, color: isDark ? AppColors.slate400 : AppColors.slate500),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: AppColors.emerald.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text(
                    'KYC OK',
                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.emerald),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Loan Product
          DropdownButtonFormField<String>(
            initialValue: _selectedProduct,
            decoration: InputDecoration(
              labelText: 'Loan Product*',
              prefixIcon: const Icon(Icons.category_outlined, size: 20),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            ),
            items: const [
              DropdownMenuItem(value: 'Mahila Samriddhi Microloan', child: Text('Mahila Samriddhi Microloan (24% p.a.)', style: TextStyle(fontSize: 13))),
              DropdownMenuItem(value: 'Gramin Udyami Loan', child: Text('Gramin Udyami Loan (24% p.a.)', style: TextStyle(fontSize: 13))),
              DropdownMenuItem(value: 'Kisan & Pashupalan Credit', child: Text('Kisan & Pashupalan Credit (22% p.a.)', style: TextStyle(fontSize: 13))),
            ],
            onChanged: (v) => setState(() => _selectedProduct = v ?? _selectedProduct),
          ),
          const SizedBox(height: 14),

          // Requested Amount
          ApnaTextField(
            label: 'Requested Loan Amount (₹)*',
            hintText: 'e.g. 30000',
            controller: _amountController,
            keyboardType: TextInputType.number,
            prefixIconData: Icons.currency_rupee_rounded,
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 8),

          // Quick Chips for amount
          Row(
            children: [20000, 30000, 50000, 80000].map((amt) {
              final isSelected = _amount == amt;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text('₹${amt ~/ 1000}k', style: TextStyle(fontSize: 11.5, fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500)),
                  selected: isSelected,
                  selectedColor: AppColors.primary.withValues(alpha: 0.15),
                  onSelected: (_) {
                    _amountController.text = amt.toString();
                    setState(() {});
                  },
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 14),

          // Frequency & Tenure
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: _frequency,
                  decoration: InputDecoration(
                    labelText: 'EMI Frequency*',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  ),
                  items: const [
                    DropdownMenuItem(value: 'WEEKLY', child: Text('Weekly', style: TextStyle(fontSize: 13))),
                    DropdownMenuItem(value: 'HALF_MONTHLY', child: Text('Fortnightly', style: TextStyle(fontSize: 13))),
                    DropdownMenuItem(value: 'MONTHLY', child: Text('Monthly', style: TextStyle(fontSize: 13))),
                  ],
                  onChanged: (v) => setState(() => _frequency = v ?? 'WEEKLY'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: DropdownButtonFormField<int>(
                  initialValue: _tenureMonths,
                  decoration: InputDecoration(
                    labelText: 'Tenure (Months)*',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  ),
                  items: const [
                    DropdownMenuItem(value: 6, child: Text('6 Months', style: TextStyle(fontSize: 13))),
                    DropdownMenuItem(value: 12, child: Text('12 Months', style: TextStyle(fontSize: 13))),
                    DropdownMenuItem(value: 24, child: Text('24 Months', style: TextStyle(fontSize: 13))),
                  ],
                  onChanged: (v) => setState(() => _tenureMonths = v ?? 12),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Purpose
          ApnaTextField(
            label: 'Loan Purpose / Activity*',
            hintText: 'e.g. Kirana store, tailoring, livestock',
            controller: _purposeController,
            prefixIconData: Icons.business_center_outlined,
          ),
          const SizedBox(height: 16),

          // Calculation preview box
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppColors.primary.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Estimated Installment', style: TextStyle(fontSize: 11.5, color: AppColors.slate500)),
                    const SizedBox(height: 2),
                    Text(
                      '₹${_estimatedEmi.toStringAsFixed(0)} / ${_frequency.toLowerCase()}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.primary),
                    ),
                  ],
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    const Text('Total Repayable', style: TextStyle(fontSize: 11.5, color: AppColors.slate500)),
                    const SizedBox(height: 2),
                    Text(
                      '₹${(_amount * 1.24).toStringAsFixed(0)} (at 24% flat)',
                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Submit Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: _isSubmitting ? null : _submitApplication,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: _isSubmitting
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : const Text('Submit Application to Branch Manager', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
            ),
          ),
          const SizedBox(height: 10),
        ],
      ),
    );
  }
}
