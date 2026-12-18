import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../../data/models/field_models.dart';
import '../customers/customer_detail_screen.dart';
import 'collect_emi_sheet.dart';
import 'collection_receipt_dialog.dart';

class TodaysDueTab extends StatefulWidget {
  const TodaysDueTab({super.key});

  @override
  State<TodaysDueTab> createState() => _TodaysDueTabState();
}

class _TodaysDueTabState extends State<TodaysDueTab> {
  final TextEditingController _searchController = TextEditingController();
  String _selectedFilter = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return AnimatedBuilder(
      animation: FieldDataStore(),
      builder: (context, _) {
        final store = FieldDataStore();
        final query = _searchController.text.trim().toLowerCase();

        final filtered = store.customers.where((c) {
          final matchesSearch = query.isEmpty ||
              c.customerName.toLowerCase().contains(query) ||
              c.phone.contains(query) ||
              c.loanId.toLowerCase().contains(query) ||
              c.centerName.toLowerCase().contains(query);

          if (!matchesSearch) return false;

          switch (_selectedFilter) {
            case 'Pending':
              return c.status == DueStatus.pending;
            case 'Collected':
              return c.status == DueStatus.collected;
            case 'Overdue':
              return c.status == DueStatus.overdue;
            default:
              return true;
          }
        }).toList();

        final pendingCount = store.customers.where((c) => c.status == DueStatus.pending).length;
        final collectedCount = store.customers.where((c) => c.status == DueStatus.collected).length;
        final overdueCount = store.customers.where((c) => c.status == DueStatus.overdue).length;

        return Column(
          children: [
            // Top Bar with Search & Filter
            Container(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              color: isDark ? AppColors.darkSurface : Colors.white,
              child: Column(
                children: [
                  // Search Input
                  Container(
                    height: 44,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkBackground : AppColors.slate100,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: TextField(
                      controller: _searchController,
                      onChanged: (_) => setState(() {}),
                      style: const TextStyle(fontSize: 13.5),
                      decoration: InputDecoration(
                        hintText: 'Search borrower, phone, loan ID, center...',
                        hintStyle: TextStyle(
                          fontSize: 13,
                          color: isDark ? AppColors.slate400 : AppColors.slate500,
                        ),
                        prefixIcon: const Icon(Icons.search_rounded, size: 20),
                        suffixIcon: _searchController.text.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear, size: 16),
                                onPressed: () {
                                  _searchController.clear();
                                  setState(() {});
                                },
                              )
                            : null,
                        border: InputBorder.none,
                        contentPadding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Filter Chips
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _buildFilterChip('All', store.customers.length, isDark),
                        const SizedBox(width: 8),
                        _buildFilterChip('Pending', pendingCount, isDark, color: AppColors.amber),
                        const SizedBox(width: 8),
                        _buildFilterChip('Collected', collectedCount, isDark, color: AppColors.emerald),
                        const SizedBox(width: 8),
                        _buildFilterChip('Overdue', overdueCount, isDark, color: AppColors.rose),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1, thickness: 1),

            // Due List
            Expanded(
              child: filtered.isEmpty
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.check_circle_outline_rounded,
                            size: 48,
                            color: isDark ? AppColors.slate600 : AppColors.slate400,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No borrowers in this filter',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: isDark ? AppColors.slate400 : AppColors.slate600,
                            ),
                          ),
                        ],
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      itemCount: filtered.length,
                      separatorBuilder: (_, index) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final customer = filtered[index];
                        return _buildCustomerDueCard(context, customer, isDark);
                      },
                    ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildFilterChip(String label, int count, bool isDark, {Color? color}) {
    final isSelected = _selectedFilter == label;
    final activeColor = color ?? AppColors.primary;

    return InkWell(
      onTap: () => setState(() => _selectedFilter = label),
      borderRadius: BorderRadius.circular(20),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected
              ? activeColor.withValues(alpha: 0.15)
              : (isDark ? AppColors.darkBackground : AppColors.slate100),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isSelected
                ? activeColor
                : (isDark ? AppColors.darkBorder : AppColors.slate200),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected
                    ? (isDark ? Colors.white : activeColor)
                    : (isDark ? AppColors.slate300 : AppColors.slate700),
              ),
            ),
            const SizedBox(width: 5),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
              decoration: BoxDecoration(
                color: isSelected
                    ? activeColor
                    : (isDark ? AppColors.slate700 : AppColors.slate300),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '$count',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: isSelected ? Colors.white : AppColors.slate800,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCustomerDueCard(BuildContext context, DueCustomer customer, bool isDark) {
    Color statusColor;
    String statusText;
    IconData statusIcon;

    switch (customer.status) {
      case DueStatus.collected:
        statusColor = AppColors.emerald;
        statusText = 'Collected';
        statusIcon = Icons.check_circle_rounded;
        break;
      case DueStatus.overdue:
        statusColor = AppColors.rose;
        statusText = '${customer.overdueDays}d Overdue';
        statusIcon = Icons.warning_rounded;
        break;
      case DueStatus.pending:
        statusColor = AppColors.amber;
        statusText = 'Due Today';
        statusIcon = Icons.access_time_rounded;
        break;
    }

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSurface : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: customer.status == DueStatus.overdue
              ? AppColors.rose.withValues(alpha: 0.5)
              : (isDark ? AppColors.darkBorder : AppColors.slate200),
          width: customer.status == DueStatus.overdue ? 1.5 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => CustomerDetailScreen(customer: customer),
              ),
            );
          },
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top Row: Avatar + Name + Status Pill
                Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundColor: statusColor.withValues(alpha: 0.12),
                      child: Text(
                        customer.customerName.substring(0, 1),
                        style: TextStyle(
                          color: statusColor,
                          fontWeight: FontWeight.w700,
                          fontSize: 15,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            customer.customerName,
                            style: const TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '${customer.centerName} • ${customer.groupName}',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: isDark ? AppColors.slate400 : AppColors.slate500,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: statusColor.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(statusIcon, size: 12, color: statusColor),
                          const SizedBox(width: 4),
                          Text(
                            statusText,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: statusColor,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Middle Row: Loan ID, Address & Phone
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.darkBackground : AppColors.slate50,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Loan A/C: ${customer.loanId}',
                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
                          ),
                          Text(
                            customer.address,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11,
                              color: isDark ? AppColors.slate400 : AppColors.slate500,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        'Inst. ${customer.installmentNumber}/${customer.totalInstallments}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: isDark ? AppColors.slate300 : AppColors.slate600,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),

                // Bottom Row: Due Amount + Action Button
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Due Amount',
                          style: TextStyle(
                            fontSize: 11,
                            color: isDark ? AppColors.slate400 : AppColors.slate500,
                          ),
                        ),
                        Text(
                          '₹${customer.emiAmount.toStringAsFixed(0)}',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            color: customer.status == DueStatus.collected
                                ? AppColors.emerald
                                : (isDark ? Colors.white : AppColors.slate900),
                          ),
                        ),
                      ],
                    ),
                    if (customer.status == DueStatus.collected)
                      OutlinedButton.icon(
                        onPressed: () {
                          final receipts = FieldDataStore().receipts;
                          final match = receipts.firstWhere(
                            (r) => r.loanId == customer.loanId,
                            orElse: () => CollectionReceipt(
                              receiptNo: 'RCP-HIST-102',
                              loanId: customer.loanId,
                              customerName: customer.customerName,
                              customerPhone: customer.phone,
                              centerName: customer.centerName,
                              amount: customer.emiAmount,
                              paymentMode: 'Cash',
                              timestamp: DateTime.now(),
                              officerName: 'Rajesh Kumar',
                              remainingBalance: customer.outstandingBalance,
                            ),
                          );
                          CollectionReceiptDialog.show(context, match);
                        },
                        icon: const Icon(Icons.receipt_long_rounded, size: 16),
                        label: const Text('View Slip'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.emerald,
                          side: const BorderSide(color: AppColors.emerald),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        ),
                      )
                    else
                      ElevatedButton.icon(
                        onPressed: () => CollectEmiSheet.show(context, customer),
                        icon: const Icon(Icons.payments_rounded, size: 16),
                        label: const Text('Collect EMI'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: customer.status == DueStatus.overdue
                              ? AppColors.rose
                              : AppColors.primary,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
