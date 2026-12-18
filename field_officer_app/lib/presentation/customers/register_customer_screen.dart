import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/components/apna_text_field.dart';
import '../../core/services/api_service.dart';
import '../../core/theme/app_colors.dart';
import '../../data/services/field_data_store.dart';
import '../../data/models/field_models.dart';

class RegisterCustomerScreen extends StatefulWidget {
  const RegisterCustomerScreen({super.key});

  @override
  State<RegisterCustomerScreen> createState() => _RegisterCustomerScreenState();
}

class _RegisterCustomerScreenState extends State<RegisterCustomerScreen> {
  final _formKey = GlobalKey<FormState>();

  // Text Controllers
  final _nameController = TextEditingController();
  final _guardianController = TextEditingController();
  final _mobileController = TextEditingController();
  final _altMobileController = TextEditingController();
  final _addressController = TextEditingController();
  final _addressLine2Controller = TextEditingController();
  final _pincodeController = TextEditingController();
  List<Map<String, String>> _states = [];
  List<Map<String, String>> _districts = [];
  List<Map<String, String>> _blocks = [];
  String? _stateId;
  String? _districtId;
  String? _blockId;
  final _dobController = TextEditingController(text: '15/08/1992');
  final _ageController = TextEditingController(text: '34');
  final _aadhaarController = TextEditingController();
  final _panController = TextEditingController();
  final _bankNameController = TextEditingController(text: 'State Bank of India');
  final _accountNumberController = TextEditingController();
  final _ifscController = TextEditingController(text: 'SBIN0001234');

  String _gender = 'FEMALE';
  String _selectedCenter = 'Main Branch Centre';
  String _selectedGroup = 'SHG Group 01';

  bool _hasAadhaar = true;
  bool _hasPan = false;
  bool _hasCheque = true;
  bool _hasStamp = true;
  bool _hasElectricity = true;

  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    final store = FieldDataStore();
    if (store.centers.isNotEmpty) {
      _selectedCenter = store.centers.first.centerName;
    }
    _loadStates();
  }

  Future<void> _loadStates() async {
    final rows = await ApiService().fetchLocation('states?limit=200');
    if (!mounted) return;
    setState(() {
      _states = rows
          .map((row) => {'id': row['stateId']?.toString() ?? '', 'name': row['name']?.toString() ?? ''})
          .where((row) => row['id']!.isNotEmpty)
          .toList();
    });
  }

  Future<void> _loadDistricts(String stateId) async {
    final rows = await ApiService().fetchLocation('districts?stateId=$stateId&limit=200');
    if (!mounted) return;
    setState(() {
      _districts = rows
          .map((row) => {'id': row['districtId']?.toString() ?? '', 'name': row['name']?.toString() ?? ''})
          .where((row) => row['id']!.isNotEmpty)
          .toList();
    });
  }

  Future<void> _loadBlocks(String districtId) async {
    final rows = await ApiService().fetchLocation('blocks?districtId=$districtId&limit=200');
    if (!mounted) return;
    setState(() {
      _blocks = rows
          .map((row) => {
                'id': row['blockId']?.toString() ?? '',
                'name': row['name']?.toString() ?? '',
                'pincode': row['pincode']?.toString() ?? '',
              })
          .where((row) => row['id']!.isNotEmpty)
          .toList();
    });
  }

  String _placeName(List<Map<String, String>> rows, String? id) {
    for (final row in rows) {
      if (row['id'] == id) return row['name'] ?? '';
    }
    return '';
  }

  Widget _placeDropdown({
    required String label,
    required String? value,
    required List<Map<String, String>> items,
    required ValueChanged<String?> onChanged,
    required String? Function(String?) validator,
  }) {
    final safe = items.any((item) => item['id'] == value) ? value : null;
    return DropdownButtonFormField<String>(
      key: ValueKey('$label-${safe ?? ''}-${items.length}'),
      initialValue: safe,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      ),
      items: items
          .map((item) => DropdownMenuItem(value: item['id'], child: Text(item['name'] ?? '', style: const TextStyle(fontSize: 13))))
          .toList(),
      onChanged: onChanged,
      validator: validator,
    );
  }

  @override
  void dispose() {
    _nameController.dispose();
    _guardianController.dispose();
    _mobileController.dispose();
    _altMobileController.dispose();
    _addressController.dispose();
    _addressLine2Controller.dispose();
    _pincodeController.dispose();
    _dobController.dispose();
    _ageController.dispose();
    _aadhaarController.dispose();
    _panController.dispose();
    _bankNameController.dispose();
    _accountNumberController.dispose();
    _ifscController.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    if (_formKey.currentState?.validate() ?? false) {
      setState(() => _isSubmitting = true);

      final store = FieldDataStore();
      final input = NewCustomerInput(
        fullName: _nameController.text.trim(),
        fatherHusbandName: _guardianController.text.trim(),
        gender: _gender,
        dob: _dobController.text.trim(),
        age: int.tryParse(_ageController.text.trim()) ?? 30,
        mobileNumber: _mobileController.text.trim(),
        alternateMobile: _altMobileController.text.trim(),
        address: _addressController.text.trim(),
        addressLine2: _addressLine2Controller.text.trim(),
        stateId: _stateId ?? '',
        stateName: _placeName(_states, _stateId),
        districtId: _districtId ?? '',
        districtName: _placeName(_districts, _districtId),
        blockId: _blockId ?? '',
        blockName: _placeName(_blocks, _blockId),
        pincode: _pincodeController.text.trim(),
        branchId: store.officer.branchId ?? 'br-patna',
        branchName: store.officer.branch,
        centerId: 'CTR-01',
        centerName: _selectedCenter,
        groupId: 'GRP-01',
        groupName: _selectedGroup,
        aadhaarNumber: _aadhaarController.text.trim(),
        panNumber: _panController.text.trim().toUpperCase(),
        bankName: _bankNameController.text.trim(),
        accountNumber: _accountNumberController.text.trim(),
        ifsc: _ifscController.text.trim().toUpperCase(),
        hasAadhaarCard: _hasAadhaar,
        hasPanCard: _hasPan,
        hasCancelledCheque: _hasCheque,
        hasStampPaper: _hasStamp,
        hasElectricityBill: _hasElectricity,
      );

      final success = await store.registerCustomer(input);

      if (!mounted) return;
      setState(() => _isSubmitting = false);

      if (success) {
        _showSuccessDialog(_nameController.text.trim());
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.destructive,
            content: Text('Failed to save borrower. Please check duplicate Aadhaar or network.'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    }
  }

  void _showSuccessDialog(String name) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        contentPadding: const EdgeInsets.all(24),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.emerald.withValues(alpha: 0.12),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.check_circle_rounded,
                color: AppColors.emerald,
                size: 48,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Borrower Registered!',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '$name has been successfully onboarded to ${FieldDataStore().officer.branch} in MongoDB database.',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 12.5, color: AppColors.slate500, height: 1.4),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: AppColors.primaryLight,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: AppColors.primary.withValues(alpha: 0.3)),
              ),
              child: Text(
                'Status: KYC Verified • Center: $_selectedCenter',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: AppColors.primary,
                ),
              ),
            ),
            const SizedBox(height: 22),
            SizedBox(
              width: double.infinity,
              height: 46,
              child: ElevatedButton(
                onPressed: () {
                  Navigator.of(ctx).pop();
                  Navigator.of(context).pop();
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  elevation: 0,
                ),
                child: const Text('Back to Borrowers', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final officer = FieldDataStore().officer;

    return Scaffold(
      backgroundColor: isDark ? AppColors.darkBackground : AppColors.lightBackground,
      appBar: AppBar(
        title: const Text('New Borrower Registration'),
        elevation: 0,
      ),
      body: SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Branch Info Banner
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.darkSurface : Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.apartment_rounded, color: AppColors.primary, size: 20),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            officer.branch,
                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
                          ),
                          Text(
                            'Assigning to Field Officer: ${officer.name} (${officer.id})',
                            style: const TextStyle(fontSize: 11, color: AppColors.slate500),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Step 1: Personal Details
              _buildSectionCard(
                isDark: isDark,
                icon: Icons.person_outline_rounded,
                title: '1. Personal Information',
                children: [
                  ApnaTextField(
                    label: 'Full Name (as per Aadhaar)*',
                    hintText: 'e.g. Sunita Devi',
                    controller: _nameController,
                    prefixIconData: Icons.badge_outlined,
                    validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Father / Husband Name*',
                    hintText: 'e.g. Rajesh Yadav',
                    controller: _guardianController,
                    prefixIconData: Icons.family_restroom_rounded,
                    validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: _gender,
                          decoration: InputDecoration(
                            labelText: 'Gender*',
                            prefixIcon: const Icon(Icons.person_outline, size: 20),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'FEMALE', child: Text('Female', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'MALE', child: Text('Male', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'OTHER', child: Text('Other', style: TextStyle(fontSize: 13))),
                          ],
                          onChanged: (v) => setState(() => _gender = v ?? 'FEMALE'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      SizedBox(
                        width: 90,
                        child: ApnaTextField(
                          label: 'Age*',
                          hintText: '34',
                          controller: _ageController,
                          keyboardType: TextInputType.number,
                          validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Date of Birth',
                    hintText: 'DD/MM/YYYY',
                    controller: _dobController,
                    prefixIconData: Icons.calendar_today_rounded,
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: ApnaTextField(
                          label: 'Mobile Number*',
                          hintText: '10-digit mobile',
                          controller: _mobileController,
                          prefixIconData: Icons.phone_android_rounded,
                          keyboardType: TextInputType.phone,
                          validator: (v) => v == null || v.length < 10 ? 'Enter 10 digits' : null,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ApnaTextField(
                          label: 'Alternate Mobile',
                          hintText: 'Optional',
                          controller: _altMobileController,
                          keyboardType: TextInputType.phone,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _placeDropdown(
                    label: 'State*',
                    value: _stateId,
                    items: _states,
                    validator: (v) => v == null || v.isEmpty ? 'Select state' : null,
                    onChanged: (value) {
                      setState(() {
                        _stateId = value;
                        _districtId = null;
                        _blockId = null;
                        _districts = [];
                        _blocks = [];
                      });
                      if (value != null) _loadDistricts(value);
                    },
                  ),
                  const SizedBox(height: 12),
                  _placeDropdown(
                    label: 'District*',
                    value: _districtId,
                    items: _districts,
                    validator: (v) => v == null || v.isEmpty ? 'Select district' : null,
                    onChanged: (value) {
                      setState(() {
                        _districtId = value;
                        _blockId = null;
                        _blocks = [];
                      });
                      if (value != null) _loadBlocks(value);
                    },
                  ),
                  const SizedBox(height: 12),
                  _placeDropdown(
                    label: 'Block*',
                    value: _blockId,
                    items: _blocks,
                    validator: (v) => v == null || v.isEmpty ? 'Select block' : null,
                    onChanged: (value) {
                      String pin = '';
                      for (final row in _blocks) {
                        if (row['id'] == value) pin = row['pincode'] ?? '';
                      }
                      setState(() => _blockId = value);
                      if (pin.isNotEmpty) _pincodeController.text = pin;
                    },
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Address line 1*',
                    hintText: 'House, street, village',
                    controller: _addressController,
                    prefixIconData: Icons.home_outlined,
                    validator: (v) => v == null || v.trim().length < 3 ? 'Enter address line 1' : null,
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Address line 2',
                    hintText: 'Landmark, post office',
                    controller: _addressLine2Controller,
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Pincode*',
                    hintText: '6 digits',
                    controller: _pincodeController,
                    keyboardType: TextInputType.number,
                    validator: (v) => v == null || !RegExp(r'^\d{6}$').hasMatch(v.trim()) ? 'Enter 6 digit pincode' : null,
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Step 2: Center & Group Mapping
              _buildSectionCard(
                isDark: isDark,
                icon: Icons.groups_outlined,
                title: '2. Center & Group Mapping',
                children: [
                  DropdownButtonFormField<String>(
                    initialValue: _selectedCenter,
                    decoration: InputDecoration(
                      labelText: 'Select Meeting Center (SHG)*',
                      prefixIcon: const Icon(Icons.meeting_room_outlined, size: 20),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    ),
                    items: {
                      _selectedCenter,
                      'Kalyani Mahila Mandal',
                      'Lakshmi Self Help Group',
                      'Saraswati Vikas Samiti',
                    }.map((c) => DropdownMenuItem(value: c, child: Text(c, style: const TextStyle(fontSize: 13)))).toList(),
                    onChanged: (v) => setState(() => _selectedCenter = v ?? _selectedCenter),
                  ),
                  const SizedBox(height: 14),
                  DropdownButtonFormField<String>(
                    initialValue: _selectedGroup,
                    decoration: InputDecoration(
                      labelText: 'Select Group / Leader*',
                      prefixIcon: const Icon(Icons.group_work_outlined, size: 20),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'SHG Group 01', child: Text('SHG Group 01 (Alpha)', style: TextStyle(fontSize: 13))),
                      DropdownMenuItem(value: 'SHG Group 02', child: Text('SHG Group 02 (Beta)', style: TextStyle(fontSize: 13))),
                      DropdownMenuItem(value: 'SHG Group 03', child: Text('SHG Group 03 (Gamma)', style: TextStyle(fontSize: 13))),
                    ],
                    onChanged: (v) => setState(() => _selectedGroup = v ?? _selectedGroup),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Step 3: KYC & Bank Account
              _buildSectionCard(
                isDark: isDark,
                icon: Icons.account_balance_outlined,
                title: '3. KYC Documents & Bank Account',
                children: [
                  ApnaTextField(
                    label: 'Aadhaar Number (12 Digits)*',
                    hintText: 'e.g. 987654321012',
                    controller: _aadhaarController,
                    prefixIconData: Icons.fingerprint_rounded,
                    keyboardType: TextInputType.number,
                    validator: (v) => v == null || v.trim().length < 12 ? 'Enter 12-digit Aadhaar' : null,
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'PAN Card (Optional)',
                    hintText: 'e.g. ABCDE1234F',
                    controller: _panController,
                    prefixIconData: Icons.credit_card_rounded,
                  ),
                  const SizedBox(height: 12),
                  ApnaTextField(
                    label: 'Bank Name*',
                    hintText: 'e.g. State Bank of India',
                    controller: _bankNameController,
                    prefixIconData: Icons.account_balance_rounded,
                    validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: ApnaTextField(
                          label: 'Account Number*',
                          hintText: 'Bank Account No',
                          controller: _accountNumberController,
                          keyboardType: TextInputType.number,
                          validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                        ),
                      ),
                      const SizedBox(width: 12),
                      SizedBox(
                        width: 130,
                        child: ApnaTextField(
                          label: 'IFSC Code*',
                          hintText: 'SBIN0001234',
                          controller: _ifscController,
                          validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Step 4: Document Checklist
              _buildSectionCard(
                isDark: isDark,
                icon: Icons.checklist_rounded,
                title: '4. Physical Document Checklist',
                children: [
                  _docCheckbox('Aadhaar Card Copy (Self-Attested)', _hasAadhaar, (v) => setState(() => _hasAadhaar = v ?? true)),
                  _docCheckbox('PAN Card Copy (If Available)', _hasPan, (v) => setState(() => _hasPan = v ?? false)),
                  _docCheckbox('Bank Passbook / Cancelled Cheque', _hasCheque, (v) => setState(() => _hasCheque = v ?? true)),
                  _docCheckbox('₹100 Non-Judicial Stamp Paper', _hasStamp, (v) => setState(() => _hasStamp = v ?? true)),
                  _docCheckbox('Electricity / Gas Utility Bill', _hasElectricity, (v) => setState(() => _hasElectricity = v ?? true)),
                ],
              ),
              const SizedBox(height: 24),

              // Submit Button
              SizedBox(
                height: 52,
                child: ElevatedButton(
                  onPressed: _isSubmitting ? null : _handleSubmit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: _isSubmitting
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.2),
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: const [
                            Icon(Icons.person_add_alt_1_rounded, size: 20),
                            SizedBox(width: 8),
                            Text(
                              'Register & Save to MongoDB',
                              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                            ),
                          ],
                        ),
                ),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionCard({
    required bool isDark,
    required IconData icon,
    required String title,
    required List<Widget> children,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSurface : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark ? AppColors.darkBorder : AppColors.slate200,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: AppColors.primary),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
              ),
            ],
          ),
          const Divider(height: 20, thickness: 1),
          ...children,
        ],
      ),
    );
  }

  Widget _docCheckbox(String label, bool value, ValueChanged<bool?> onChanged) {
    return CheckboxListTile(
      value: value,
      onChanged: onChanged,
      title: Text(label, style: const TextStyle(fontSize: 12.5)),
      contentPadding: EdgeInsets.zero,
      dense: true,
      activeColor: AppColors.emerald,
      controlAffinity: ListTileControlAffinity.leading,
    );
  }
}
