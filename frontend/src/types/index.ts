export type UserRole =
  | 'SUPER_ADMIN'
  | 'BRANCH_MANAGER'
  | 'ACCOUNTANT'
  | 'FIELD_OFFICER'

export interface User {
  id: string
  name: string
  employeeId: string
  mobile: string
  email: string
  role: UserRole
  branchId?: string
  avatarUrl?: string
  branchName?: string
  status: 'ACTIVE' | 'INACTIVE'
  joiningDate: string
  password?: string
}

export interface Branch {
  id: string
  branchId?: string
  code?: string
  name: string
  district?: string
  city?: string
  state?: string
  address?: string
  addressLine1?: string
  addressLine2?: string
  stateId?: string
  stateName?: string
  districtId?: string
  districtName?: string
  blockId?: string
  blockName?: string
  pincode?: string
  managerName?: string
  manager?: string
  contactNumber?: string
  phone?: string
  email?: string
  status?: 'ACTIVE' | 'INACTIVE'
  openedDate?: string
}

export interface CustomerDocument {
  id: string
  customerId: string
  name: string
  type:
    | 'Aadhaar Card'
    | 'PAN Card'
    | 'Voter ID'
    | 'Cancelled Cheque'
    | '₹100 Stamp Paper'
    | 'Electricity Bill'
    | 'Gas Connection Document'
    | 'Other'
  fileUrl: string
  fileName: string
  uploadDate: string
  uploadedBy: string
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
  notes?: string
}

export interface Customer {
  id: string
  customerId: string // ETY-CUS-000001
  fullName: string
  photoUrl?: string
  fatherSpouseName: string
  dob: string
  age: number
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  address: string
  addressLine1?: string
  addressLine2?: string
  stateId?: string
  stateName?: string
  districtId?: string
  districtName?: string
  blockId?: string
  blockName?: string
  pincode?: string
  mobileNumber: string
  alternateNumber?: string
  
  // KYC
  aadhaarNumber: string
  panNumber: string
  voterId?: string
  kycStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
  
  // Bank
  bankName: string
  accountNumber: string
  ifsc: string
  accountHolderName: string
  
  // Organization
  branchId: string
  branchName: string
  centreId: string
  centreName: string
  groupId: string
  groupName: string
  groupLeaderName: string
  fieldOfficerId: string
  fieldOfficerName: string
  
  // Other
  referenceTicketNumber: string
  registrationDate: string
  remarks?: string
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING_KYC'
  documents?: CustomerDocument[]
}

export interface Centre {
  id: string
  centreId: string // ETY-CEN-000001
  name: string
  branchId: string
  branchName: string
  collectionDay: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'
  collectionFrequency: 'WEEKLY' | 'HALF_MONTHLY' | 'MONTHLY'
  fieldOfficerId: string
  fieldOfficerName: string
  status: 'ACTIVE' | 'INACTIVE'
  remarks?: string
  address?: string
  addressLine1?: string
  addressLine2?: string
  stateId?: string
  stateName?: string
  districtId?: string
  districtName?: string
  blockId?: string
  blockName?: string
  pincode?: string
  totalGroups?: number
  totalMembers?: number
}

export interface Group {
  id: string
  groupId: string // ETY-GRP-000001
  name: string
  centreId: string
  centreName: string
  branchId: string
  branchName: string
  groupLeaderId: string
  groupLeaderName: string
  membersCount: number
  formationDate: string
  collectionDay: string
  fieldOfficerId: string
  fieldOfficerName: string
  status: 'ACTIVE' | 'INACTIVE'
}

export type CollectionFrequency = 'WEEKLY' | 'HALF_MONTHLY' | 'MONTHLY'
export type InterestType = 'FLAT' | 'REDUCING'

export type LoanApplicationStatus =
  | 'APPLIED'
  | 'FO_VERIFIED'
  | 'QUERY'
  | 'BM_APPROVED'
  | 'REJECTED'
  | 'READY_FOR_DISBURSEMENT'
  | 'DISBURSED'
  | 'ACTIVE'
  | 'OVERDUE'
  | 'CLOSED'

export interface LoanApplication {
  id: string
  applicationNumber: string // ETY-APP-2026-000001
  customerId: string
  customerName: string
  branchId: string
  branchName: string
  centreId: string
  centreName: string
  groupId: string
  groupName: string
  fieldOfficerId: string
  fieldOfficerName: string
  loanProduct: string
  requestedAmount: number
  interestRate: number // Min 20%
  interestType: InterestType
  tenureMonths: number
  frequency: CollectionFrequency
  purpose: string
  applicationDate: string
  status: LoanApplicationStatus
  foVerifiedDate?: string
  bmApprovedDate?: string
  remarks?: string
}

export interface EMIScheduleItem {
  installmentNumber: number
  dueDate: string
  principal: number
  interest: number
  totalDue: number
  paidAmount: number
  pendingAmount: number
  status: 'UPCOMING' | 'DUE' | 'PAID' | 'PARTIAL' | 'OVERDUE'
  paymentDate?: string
  receiptNumber?: string
  paymentMode?: string
  utr?: string
}

export interface LoanMaster {
  id: string
  loanCode: string // ETY-LN-2026-000001
  applicationNumber: string
  customerId: string
  customerName: string
  branchId: string
  branchName: string
  centreId: string
  centreName: string
  groupId: string
  groupName: string
  fieldOfficerId: string
  fieldOfficerName: string
  loanProduct: string
  loanAmount: number
  interestRate: number
  interestType: InterestType
  interestAmount: number
  totalPayable: number
  loanDate: string
  disbursementDate: string
  emiAmount: number
  frequency: CollectionFrequency
  tenure: number // e.g. 50 weeks or 12 months
  totalInstallments: number
  paidInstallments: number
  pendingInstallments: number
  paidAmount: number
  outstanding: number
  nextDueDate: string
  status: 'ACTIVE' | 'OVERDUE' | 'CLOSED'
  schedule: EMIScheduleItem[]
}

export interface Disbursement {
  id: string
  disbursementId: string // ETY-DIS-2026-000001
  loanCode: string
  customerId: string
  customerName: string
  branchId: string
  branchName: string
  fieldOfficerName: string
  branchManagerName: string
  bankName: string
  accountNumber: string
  ifsc: string
  loanAmount: number
  paymentMode: 'NEFT' | 'RTGS' | 'IMPS' | 'CHEQUE' | 'CASH'
  utrNumber: string
  date: string
  time: string
  status: 'PENDING' | 'VERIFIED' | 'READY' | 'DISBURSED' | 'FAILED'
  remarks?: string
}

export interface CollectionRecord {
  id: string
  collectionId: string // ETY-COL-2026-000001
  loanCode: string
  customerId: string
  customerName: string
  installmentNumber: number
  dueAmount: number
  amountReceived: number
  pendingAmount: number
  paymentMode: 'CASH' | 'UPI' | 'BANK' | 'CHEQUE'
  utrNumber?: string
  collectionDate: string
  collectedById: string
  collectedByName: string
  branchId: string
  branchName: string
  status: 'FULL' | 'PARTIAL' | 'PENDING_VERIFICATION' | 'VERIFIED'
  receiptNumber: string
  remarks?: string
}

export interface Receipt {
  id: string
  receiptNumber: string // ETY-RCP-2026-000001
  foundationName: string
  tagline?: string
  registrationNumber?: string
  address?: string
  contactNumber?: string
  email?: string
  receiptFooter?: string
  customerId: string
  customerName: string
  loanCode: string
  installmentNumber: number
  amount: number
  paymentMode: string
  utrNumber?: string
  collectionDate: string
  collectedByName: string
  branchName: string
  remarks?: string
}

export interface CashTracking {
  id: string
  date: string
  fieldOfficerId: string
  fieldOfficerName: string
  branchId: string
  branchName: string
  openingCash: number
  todayCollection: number
  cashSubmitted: number
  remainingCash: number
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'MISMATCH'
  verifiedBy?: string
  verifiedAt?: string
  remarks?: string
}

export interface BankDeposit {
  id: string
  depositId: string // ETY-BD-2026-000001
  branchId: string
  branchName: string
  accountantId: string
  accountantName: string
  depositAmount: number
  bankName: string
  depositDate: string
  slipNumber: string
  utrReferenceNumber: string
  relatedCashCollection: string
  status: 'PENDING' | 'DEPOSITED' | 'VERIFIED' | 'MISMATCH'
  remarks?: string
}

export interface ReconciliationItem {
  id: string
  date: string
  branchId: string
  branchName: string
  fieldOfficerCollection: number
  branchReceived: number
  bankDeposit: number
  onlinePayment: number
  expectedAmount: number
  actualAmount: number
  difference: number
  status: 'MATCHED' | 'PENDING' | 'MISMATCH'
  remarks?: string
}

export interface AuditLogItem {
  id: string
  userId: string
  userName: string
  role: UserRole
  module: string
  action: string
  recordId: string
  date: string
  time: string
  oldValue?: string
  newValue?: string
  remarks?: string
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  type:
    | 'APPROVAL'
    | 'DUE'
    | 'OVERDUE'
    | 'KYC'
    | 'DISBURSEMENT'
    | 'CASH'
    | 'RECONCILIATION'
  read: boolean
  createdAt: string
  link?: string
}

export interface LoanProductSetting {
  id: string
  name: string
  code: string
  minAmount: number
  maxAmount: number
  minInterestRate: number // >= 20%
  defaultInterestRate: number
  interestMethod: InterestType
  supportedFrequencies: CollectionFrequency[]
  defaultTenure: number
  processingFeePercent: number
  status: 'ACTIVE' | 'INACTIVE'
}

export interface SystemSettings {
  foundationName: string
  tagline: string
  registrationNumber: string
  address: string
  contactNumber: string
  email: string
  receiptFooter: string
  minAnnualInterestRate: number
  supportedFrequencies: CollectionFrequency[]
  loanProducts: LoanProductSetting[]
}

export interface PaginationMetadata {
  total: number
  page: number
  limit: number
  totalPages: number
  hasPrevPage: boolean
  hasNextPage: boolean
  prevPage: number | null
  nextPage: number | null
}

export interface PaginatedResponse<T> {
  items: T[]
  pagination: PaginationMetadata
}

export interface PaginationParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc' | 1 | -1
  paginate?: boolean | string
  [key: string]: any
}
