class OfficerProfile {
  final String id;
  final String name;
  final String phone;
  final String branch;
  final String designation;
  final double todayTarget;
  final double collectedToday;
  final double cashInHand;
  final int completedVisits;
  final int totalVisits;
  final String? branchId;
  final String? email;
  final String? token;

  const OfficerProfile({
    required this.id,
    required this.name,
    required this.phone,
    required this.branch,
    required this.designation,
    required this.todayTarget,
    required this.collectedToday,
    required this.cashInHand,
    required this.completedVisits,
    required this.totalVisits,
    this.branchId,
    this.email,
    this.token,
  });

  OfficerProfile copyWith({
    String? id,
    String? name,
    String? phone,
    String? branch,
    String? designation,
    double? todayTarget,
    double? collectedToday,
    double? cashInHand,
    int? completedVisits,
    int? totalVisits,
    String? branchId,
    String? email,
    String? token,
  }) {
    return OfficerProfile(
      id: id ?? this.id,
      name: name ?? this.name,
      phone: phone ?? this.phone,
      branch: branch ?? this.branch,
      designation: designation ?? this.designation,
      todayTarget: todayTarget ?? this.todayTarget,
      collectedToday: collectedToday ?? this.collectedToday,
      cashInHand: cashInHand ?? this.cashInHand,
      completedVisits: completedVisits ?? this.completedVisits,
      totalVisits: totalVisits ?? this.totalVisits,
      branchId: branchId ?? this.branchId,
      email: email ?? this.email,
      token: token ?? this.token,
    );
  }
}

enum DueStatus { pending, collected, overdue }

class DueCustomer {
  final String loanId;
  final String customerId;
  final String customerName;
  final String phone;
  final String address;
  final String centerName;
  final String groupName;
  final double emiAmount;
  final String dueDate;
  final int installmentNumber;
  final int totalInstallments;
  final int overdueDays;
  final DueStatus status;
  final double outstandingBalance;
  final String? kycStatus;
  final String? lastPaymentDate;

  DueCustomer({
    required this.loanId,
    required this.customerId,
    required this.customerName,
    required this.phone,
    required this.address,
    required this.centerName,
    required this.groupName,
    required this.emiAmount,
    required this.dueDate,
    required this.installmentNumber,
    required this.totalInstallments,
    this.overdueDays = 0,
    required this.status,
    required this.outstandingBalance,
    this.kycStatus = 'Verified',
    this.lastPaymentDate,
  });

  DueCustomer copyWith({
    DueStatus? status,
    int? overdueDays,
    String? lastPaymentDate,
    double? outstandingBalance,
  }) {
    return DueCustomer(
      loanId: loanId,
      customerId: customerId,
      customerName: customerName,
      phone: phone,
      address: address,
      centerName: centerName,
      groupName: groupName,
      emiAmount: emiAmount,
      dueDate: dueDate,
      installmentNumber: installmentNumber,
      totalInstallments: totalInstallments,
      overdueDays: overdueDays ?? this.overdueDays,
      status: status ?? this.status,
      outstandingBalance: outstandingBalance ?? this.outstandingBalance,
      kycStatus: kycStatus,
      lastPaymentDate: lastPaymentDate ?? this.lastPaymentDate,
    );
  }
}

class CenterMeeting {
  final String id;
  final String centerName;
  final String centerCode;
  final String meetingTime;
  final String centerLeader;
  final String leaderPhone;
  final String village;
  final int totalMembers;
  final double totalDue;
  final double collectedAmount;
  final String status; // 'Upcoming', 'In Progress', 'Completed'

  const CenterMeeting({
    required this.id,
    required this.centerName,
    required this.centerCode,
    required this.meetingTime,
    required this.centerLeader,
    required this.leaderPhone,
    required this.village,
    required this.totalMembers,
    required this.totalDue,
    required this.collectedAmount,
    required this.status,
  });
}

class CollectionReceipt {
  final String receiptNo;
  final String loanId;
  final String customerName;
  final String customerPhone;
  final String centerName;
  final double amount;
  final String paymentMode;
  final DateTime timestamp;
  final String officerName;
  final double remainingBalance;

  const CollectionReceipt({
    required this.receiptNo,
    required this.loanId,
    required this.customerName,
    required this.customerPhone,
    required this.centerName,
    required this.amount,
    required this.paymentMode,
    required this.timestamp,
    required this.officerName,
    required this.remainingBalance,
  });
}

class NewCustomerInput {
  final String fullName;
  final String fatherHusbandName;
  final String gender;
  final String dob;
  final int age;
  final String mobileNumber;
  final String alternateMobile;
  final String address;
  final String addressLine2;
  final String stateId;
  final String stateName;
  final String districtId;
  final String districtName;
  final String blockId;
  final String blockName;
  final String pincode;
  final String branchId;
  final String branchName;
  final String centerId;
  final String centerName;
  final String groupId;
  final String groupName;
  final String aadhaarNumber;
  final String panNumber;
  final String bankName;
  final String accountNumber;
  final String ifsc;
  final bool hasAadhaarCard;
  final bool hasPanCard;
  final bool hasCancelledCheque;
  final bool hasStampPaper;
  final bool hasElectricityBill;

  const NewCustomerInput({
    required this.fullName,
    required this.fatherHusbandName,
    this.gender = 'FEMALE',
    required this.dob,
    required this.age,
    required this.mobileNumber,
    this.alternateMobile = '',
    required this.address,
    this.addressLine2 = '',
    required this.stateId,
    required this.stateName,
    required this.districtId,
    required this.districtName,
    required this.blockId,
    required this.blockName,
    required this.pincode,
    required this.branchId,
    required this.branchName,
    required this.centerId,
    required this.centerName,
    required this.groupId,
    required this.groupName,
    required this.aadhaarNumber,
    this.panNumber = '',
    required this.bankName,
    required this.accountNumber,
    required this.ifsc,
    this.hasAadhaarCard = true,
    this.hasPanCard = false,
    this.hasCancelledCheque = true,
    this.hasStampPaper = true,
    this.hasElectricityBill = true,
  });

  Map<String, dynamic> toJson({required String officerId, required String officerName}) {
    return {
      'fullName': fullName,
      'fatherOrHusbandName': fatherHusbandName,
      'gender': gender,
      'dob': dob,
      'age': age,
      'mobileNumber': mobileNumber,
      'alternateMobile': alternateMobile,
      'address': address,
      'addressLine1': address,
      'addressLine2': addressLine2,
      'stateId': stateId,
      'stateName': stateName,
      'districtId': districtId,
      'districtName': districtName,
      'blockId': blockId,
      'blockName': blockName,
      'pincode': pincode,
      'branchId': branchId,
      'branchName': branchName,
      'centreId': centerId,
      'centreName': centerName,
      'groupId': groupId,
      'groupName': groupName,
      'fieldOfficerId': officerId,
      'fieldOfficerName': officerName,
      'aadhaarNumber': aadhaarNumber,
      'panNumber': panNumber,
      'bankName': bankName,
      'accountNumber': accountNumber,
      'ifsc': ifsc,
      'accountHolderName': fullName,
      'kycStatus': 'VERIFIED',
      'status': 'ACTIVE',
    };
  }
}

class LoanApplicationInput {
  final String customerId;
  final String customerName;
  final double requestedAmount;
  final int tenureMonths;
  final String frequency;
  final String purpose;
  final String loanProduct;

  const LoanApplicationInput({
    required this.customerId,
    required this.customerName,
    required this.requestedAmount,
    this.tenureMonths = 12,
    this.frequency = 'WEEKLY',
    this.purpose = 'Micro Enterprise Expansion',
    this.loanProduct = 'Micro Enterprise Loan (MEL)',
  });

  Map<String, dynamic> toJson({
    required String branchId,
    required String branchName,
    required String officerId,
    required String officerName,
  }) {
    return {
      'customerId': customerId,
      'customerName': customerName,
      'requestedAmount': requestedAmount,
      'interestRate': 24,
      'interestType': 'FLAT',
      'tenureMonths': tenureMonths,
      'frequency': frequency,
      'purpose': purpose,
      'loanProduct': loanProduct,
      'branchId': branchId,
      'branchName': branchName,
      'fieldOfficerId': officerId,
      'fieldOfficerName': officerName,
    };
  }
}
