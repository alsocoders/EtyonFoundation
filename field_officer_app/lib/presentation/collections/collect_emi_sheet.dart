import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../core/components/apna_bottom_sheet.dart';
import '../../core/components/apna_text_field.dart';
import '../../core/services/api_service.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../../data/models/field_models.dart';
import 'collection_receipt_dialog.dart';

class CollectEmiSheet extends StatefulWidget {
  final DueCustomer customer;

  const CollectEmiSheet({super.key, required this.customer});

  static Future<void> show(BuildContext context, DueCustomer customer) {
    return ApnaBottomSheet.show(
      context: context,
      title: 'Collect Loan EMI',
      subtitle: '${customer.customerName} • ${customer.loanId}',
      child: CollectEmiSheet(customer: customer),
    );
  }

  @override
  State<CollectEmiSheet> createState() => _CollectEmiSheetState();
}

class _CollectEmiSheetState extends State<CollectEmiSheet> {
  late TextEditingController _amountController;
  final TextEditingController _remarksController = TextEditingController();
  String _paymentMode = 'Cash';
  bool _isProcessing = false;
  Map<String, dynamic>? _pay;

  @override
  void initState() {
    super.initState();
    _amountController = TextEditingController(
      text: widget.customer.emiAmount.toStringAsFixed(0),
    );
    _amountController.addListener(() {
      if (mounted) setState(() {});
    });
    _loadPay();
  }

  Future<void> _loadPay() async {
    try {
      final res = await http.get(Uri.parse('${ApiService().baseUrl}/payments/collect-info'));
      if (!mounted || res.statusCode != 200) return;
      setState(() => _pay = jsonDecode(res.body) as Map<String, dynamic>);
    } catch (_) {}
  }

  @override
  void dispose() {
    _amountController.dispose();
    _remarksController.dispose();
    super.dispose();
  }

  void _submitCollection() async {
    final amount = double.tryParse(_amountController.text) ?? 0;
    if (amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a valid amount')),
      );
      return;
    }

    setState(() => _isProcessing = true);
    await Future.delayed(const Duration(milliseconds: 500));
    if (!mounted) return;

    await FieldDataStore().recordCollection(
      loanId: widget.customer.loanId,
      amount: amount,
      paymentMode: _paymentMode,
    );

    if (!mounted) return;
    Navigator.of(context).pop(); // close sheet

    if (FieldDataStore().receipts.isNotEmpty) {
      final lastReceipt = FieldDataStore().receipts.first;
      CollectionReceiptDialog.show(context, lastReceipt);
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
          // Customer Summary Banner
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isDark ? AppColors.darkBackground : AppColors.slate50,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? AppColors.darkBorder : AppColors.slate200,
              ),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 22,
                  backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                  child: Text(
                    widget.customer.customerName.substring(0, 1),
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      fontSize: 16,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.customer.customerName,
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        '${widget.customer.centerName} • ${widget.customer.groupName}',
                        style: TextStyle(
                          fontSize: 12,
                          color: isDark ? AppColors.slate400 : AppColors.slate500,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    'Inst. ${widget.customer.installmentNumber}/${widget.customer.totalInstallments}',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: isDark ? AppColors.primaryDark : AppColors.primary,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Payment Mode Selector
          const Text(
            'Payment Mode',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              _buildModeChip('Cash', Icons.payments_outlined, isDark),
              const SizedBox(width: 8),
              _buildModeChip('UPI QR', Icons.qr_code_scanner_rounded, isDark),
              const SizedBox(width: 8),
              _buildModeChip('Bank / IMPS', Icons.account_balance_outlined, isDark),
            ],
          ),
          const SizedBox(height: 18),

          // Amount Input
          ApnaTextField(
            label: 'Collection Amount (₹)',
            hintText: 'Enter amount collected',
            controller: _amountController,
            keyboardType: TextInputType.number,
            prefixIconData: Icons.currency_rupee_rounded,
          ),
          const SizedBox(height: 8),

          // Quick Amount Pills
          Row(
            children: [
              Text(
                'Quick: ',
                style: TextStyle(
                  fontSize: 11.5,
                  color: isDark ? AppColors.slate400 : AppColors.slate500,
                ),
              ),
              _quickAmountButton(widget.customer.emiAmount, 'Full EMI'),
              const SizedBox(width: 6),
              _quickAmountButton(widget.customer.emiAmount * 2, '2x EMI'),
              const SizedBox(width: 6),
              _quickAmountButton(widget.customer.emiAmount / 2, 'Half EMI'),
            ],
          ),
          const SizedBox(height: 16),
          if (_paymentMode == 'UPI QR') _upiBox(isDark),
          if (_paymentMode == 'Bank / IMPS') _bankBox(isDark),

          // Remarks Input
          ApnaTextField(
            label: 'Collector Remarks (Optional)',
            hintText: 'e.g. Paid in cash at doorstep, next date agreed',
            controller: _remarksController,
            prefixIconData: Icons.notes_rounded,
            maxLines: 2,
          ),
          const SizedBox(height: 24),

          // Submit Collection Button
          SizedBox(
            width: double.infinity,
            height: 50,
            child: ElevatedButton(
              onPressed: _isProcessing ? null : _submitCollection,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.emerald,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: _isProcessing
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.2,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    )
                  : Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: const [
                        Icon(Icons.check_circle_outline, size: 20),
                        SizedBox(width: 8),
                        Text(
                          'Confirm & Generate Receipt',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _upiBox(bool isDark) {
    final amount = double.tryParse(_amountController.text) ?? widget.customer.emiAmount;
    final note = Uri.encodeComponent('${widget.customer.loanId} ${widget.customer.customerName}');
    final src = '${ApiService().baseUrl}/payments/qr?amount=$amount&note=$note';
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: Image.network(src, width: 112, height: 112, fit: BoxFit.cover),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Pay with UPI', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                Text(_pay?['merchantName']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
                Text(_pay?['upiId']?.toString() ?? 'UPI not set', style: const TextStyle(fontSize: 12)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bankBox(bool isDark) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Pay to this account', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
          const SizedBox(height: 4),
          Text(_pay?['accountName']?.toString() ?? 'Account name not set', style: const TextStyle(fontSize: 12)),
          Text(_pay?['accountNumber']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
          Text(_pay?['ifsc']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
        ],
      ),
    );
  }

  Widget _buildModeChip(String mode, IconData icon, bool isDark) {
    final isSelected = _paymentMode == mode;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _paymentMode = mode),
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: isSelected
                ? AppColors.primary.withValues(alpha: 0.12)
                : (isDark ? AppColors.darkBackground : AppColors.slate100),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: isSelected
                  ? AppColors.primary
                  : (isDark ? AppColors.darkBorder : AppColors.slate200),
              width: isSelected ? 1.5 : 1,
            ),
          ),
          child: Column(
            children: [
              Icon(
                icon,
                size: 20,
                color: isSelected
                    ? (isDark ? AppColors.primaryDark : AppColors.primary)
                    : (isDark ? AppColors.slate400 : AppColors.slate600),
              ),
              const SizedBox(height: 4),
              Text(
                mode,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                  color: isSelected
                      ? (isDark ? AppColors.primaryDark : AppColors.primary)
                      : (isDark ? Colors.white : AppColors.slate800),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _quickAmountButton(double amount, String label) {
    return InkWell(
      onTap: () => setState(() => _amountController.text = amount.toStringAsFixed(0)),
      borderRadius: BorderRadius.circular(6),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(
          color: AppColors.primary.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Text(
          '$label (₹${amount.toStringAsFixed(0)})',
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: AppColors.primary,
          ),
        ),
      ),
    );
  }
}
