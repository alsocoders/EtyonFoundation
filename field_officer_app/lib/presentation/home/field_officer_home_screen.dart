import 'package:flutter/material.dart';
import '../../core/components/apna_confirm_dialog.dart';
import '../../core/constants/app_assets.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../auth/login_screen.dart';
import '../centers/centers_tab.dart';
import '../collections/todays_due_tab.dart';
import '../customers/customers_tab.dart';
import 'field_officer_dashboard_tab.dart';

class FieldOfficerHomeScreen extends StatefulWidget {
  const FieldOfficerHomeScreen({super.key});

  @override
  State<FieldOfficerHomeScreen> createState() => _FieldOfficerHomeScreenState();
}

class _FieldOfficerHomeScreenState extends State<FieldOfficerHomeScreen> {
  int _currentIndex = 0;

  final List<String> _titles = [
    'Field Operations',
    "Today's EMI Due",
    'Borrowers Directory',
    'Center Meetings (SHG)',
  ];

  void _handleLogout() async {
    final confirmed = await ApnaConfirmDialog.show(
      context: context,
      title: 'Sign Out Officer Session',
      message: 'Are you sure you want to end your field collection session?',
      confirmText: 'Sign Out',
      confirmColor: AppColors.destructive,
      icon: Icons.logout_rounded,
    );

    if (confirmed == true && mounted) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    final tabs = [
      FieldOfficerDashboardTab(
        onTabChange: (index) => setState(() => _currentIndex = index),
      ),
      const TodaysDueTab(),
      const CustomersTab(),
      const CentersTab(),
    ];

    return AnimatedBuilder(
      animation: FieldDataStore(),
      builder: (context, _) {
        final store = FieldDataStore();
        final officer = store.officer;

        return Scaffold(
          backgroundColor: isDark ? AppColors.darkBackground : AppColors.lightBackground,
          appBar: AppBar(
            titleSpacing: 16,
            title: Row(
              children: [
                Image.asset(
                  AppAssets.logo,
                  width: 32,
                  height: 32,
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => const Icon(
                    Icons.account_balance_wallet_rounded,
                    color: AppColors.primary,
                    size: 26,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _titles[_currentIndex],
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              color: AppColors.emerald,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              '${officer.branch} (${officer.id})',
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.slate500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                tooltip: 'Sync Records',
                icon: const Icon(Icons.sync_rounded, size: 22),
                onPressed: () async {
                  await store.loadRealData();
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Synced ${store.customers.length} real borrowers from Etyon Server!'),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  }
                },
              ),
              IconButton(
                tooltip: 'Sign Out',
                icon: const Icon(Icons.logout_rounded, size: 20),
                onPressed: _handleLogout,
              ),
            ],
          ),
      body: IndexedStack(
        index: _currentIndex,
        children: tabs,
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: isDark ? AppColors.darkSurface : Colors.white,
          border: Border(
            top: BorderSide(
              color: isDark ? AppColors.darkBorder : AppColors.slate200,
            ),
          ),
        ),
        child: SafeArea(
          child: NavigationBar(
            selectedIndex: _currentIndex,
            onDestinationSelected: (idx) => setState(() => _currentIndex = idx),
            backgroundColor: Colors.transparent,
            indicatorColor: AppColors.primary.withValues(alpha: 0.14),
            elevation: 0,
            labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.dashboard_outlined),
                selectedIcon: Icon(Icons.dashboard_rounded, color: AppColors.primary),
                label: 'Dashboard',
              ),
              NavigationDestination(
                icon: Icon(Icons.payments_outlined),
                selectedIcon: Icon(Icons.payments_rounded, color: AppColors.primary),
                label: "Today's Due",
              ),
              NavigationDestination(
                icon: Icon(Icons.people_outline_rounded),
                selectedIcon: Icon(Icons.people_rounded, color: AppColors.primary),
                label: 'Borrowers',
              ),
              NavigationDestination(
                icon: Icon(Icons.groups_outlined),
                selectedIcon: Icon(Icons.groups_rounded, color: AppColors.primary),
                label: 'Centers',
              ),
            ],
          ),
        ),
      ),
    );
  },
);
  }
}
