import 'package:flutter/material.dart';
import '../../core/components/apna_bottom_sheet.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../../data/models/field_models.dart';
import '../collections/collect_emi_sheet.dart';

class CenterMeetingSheet extends StatelessWidget {
  final CenterMeeting center;

  const CenterMeetingSheet({super.key, required this.center});

  static Future<void> show(BuildContext context, CenterMeeting center) {
    return ApnaBottomSheet.show(
      context: context,
      title: center.centerName,
      subtitle: '${center.centerCode} • ${center.meetingTime} • ${center.village}',
      child: CenterMeetingSheet(center: center),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return AnimatedBuilder(
      animation: FieldDataStore(),
      builder: (context, _) {
        final store = FieldDataStore();
        final centerCustomers =
            store.customers.where((c) => c.centerName == center.centerName).toList();

        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Meeting Leader & Target Card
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
                      radius: 20,
                      backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                      child: const Icon(Icons.groups_rounded, color: AppColors.primary),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Center Leader: ${center.centerLeader}',
                            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                          ),
                          Text(
                            '${center.leaderPhone} • ${center.totalMembers} active members',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: isDark ? AppColors.slate400 : AppColors.slate500,
                            ),
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton(
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Calling Leader ${center.centerLeader}...')),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: const Text('Call', style: TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // Members Attendance & Collection List
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Group Members EMI Sheet',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                  Text(
                    '${centerCustomers.where((c) => c.status == DueStatus.collected).length}/${centerCustomers.length} Paid',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: AppColors.emerald,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),

              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: centerCustomers.length,
                separatorBuilder: (_, index) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final customer = centerCustomers[index];
                  final isPaid = customer.status == DueStatus.collected;

                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSurface : Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: isPaid
                            ? AppColors.emerald.withValues(alpha: 0.3)
                            : (isDark ? AppColors.darkBorder : AppColors.slate200),
                      ),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 16,
                          backgroundColor: isPaid
                              ? AppColors.emerald.withValues(alpha: 0.14)
                              : AppColors.amber.withValues(alpha: 0.14),
                          child: Icon(
                            isPaid ? Icons.check : Icons.person_outline,
                            size: 16,
                            color: isPaid ? AppColors.emerald : AppColors.amber,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                customer.customerName,
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                              ),
                              Text(
                                'Due: ₹${customer.emiAmount.toStringAsFixed(0)} • Inst ${customer.installmentNumber}',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: isDark ? AppColors.slate400 : AppColors.slate500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (isPaid)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppColors.emerald.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: const Text(
                              'COLLECTED',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: AppColors.emerald,
                              ),
                            ),
                          )
                        else
                          ElevatedButton(
                            onPressed: () => CollectEmiSheet.show(context, customer),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            ),
                            child: const Text('Collect', style: TextStyle(fontSize: 11.5)),
                          ),
                      ],
                    ),
                  );
                },
              ),
              const SizedBox(height: 20),

              // Close Button
              SizedBox(
                width: double.infinity,
                child: OutlinedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Close Meeting Sheet'),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
