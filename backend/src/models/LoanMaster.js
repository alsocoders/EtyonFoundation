import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const EMIScheduleItemSchema = new mongoose.Schema(
  {
    installmentNumber: { type: Number, required: true },
    dueDate: { type: String, required: true },
    principal: { type: Number, required: true },
    interest: { type: Number, required: true },
    totalDue: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    pendingAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['UPCOMING', 'DUE', 'PAID', 'PARTIAL', 'OVERDUE'],
      default: 'UPCOMING',
    },
    paymentDate: String,
    receiptNumber: String,
    paymentMode: String,
    utr: String,
  },
  { _id: false }
)

const LoanMasterSchema = new mongoose.Schema(
  {
    loanCode: { type: String, required: true, unique: true, index: true },
    applicationNumber: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    branchId: { type: String, default: 'br-patna', index: true },
    branchName: { type: String, default: 'Patna Main Branch' },
    centreId: { type: String, default: '', index: true },
    centreName: { type: String, default: '' },
    groupId: { type: String, default: '', index: true },
    groupName: { type: String, default: '' },
    fieldOfficerId: { type: String, default: '', index: true },
    fieldOfficerName: { type: String, default: '' },
    loanProduct: { type: String, required: true },
    loanAmount: { type: Number, required: true },
    interestRate: { type: Number, required: true },
    interestType: { type: String, enum: ['FLAT', 'REDUCING'], default: 'FLAT' },
    interestAmount: { type: Number, required: true },
    totalPayable: { type: Number, required: true },
    loanDate: { type: String, required: true },
    disbursementDate: { type: String, required: true },
    emiAmount: { type: Number, required: true },
    frequency: { type: String, enum: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'], default: 'WEEKLY' },
    tenure: { type: Number, required: true },
    totalInstallments: { type: Number, required: true },
    paidInstallments: { type: Number, default: 0 },
    pendingInstallments: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    outstanding: { type: Number, required: true },
    nextDueDate: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'OVERDUE', 'CLOSED'], default: 'ACTIVE' },
    schedule: [EMIScheduleItemSchema],
  },
  baseSchemaOptions
)

export const LoanMaster = mongoose.models.LoanMaster || mongoose.model('LoanMaster', LoanMasterSchema)
