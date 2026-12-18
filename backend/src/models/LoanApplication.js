import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const LoanApplicationSchema = new mongoose.Schema(
  {
    applicationNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    branchId: { type: String, index: true },
    branchName: { type: String },
    productId: { type: String, index: true },
    centreId: { type: String, default: '', index: true },
    centreName: { type: String, default: '' },
    groupId: { type: String, default: '', index: true },
    groupName: { type: String, default: '' },
    fieldOfficerId: { type: String, default: '', index: true },
    fieldOfficerName: { type: String, default: '' },
    loanProduct: { type: String, required: true },
    requestedAmount: { type: Number, required: true },
    interestRate: { type: Number, required: true },
    interestType: { type: String, enum: ['FLAT', 'REDUCING'], default: 'FLAT' },
    tenureMonths: { type: Number, required: true },
    frequency: { type: String, enum: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'], default: 'WEEKLY' },
    purpose: { type: String, required: true },
    applicationDate: { type: String, required: true },
    status: {
      type: String,
      enum: [
        'APPLIED',
        'FO_VERIFIED',
        'QUERY',
        'BM_APPROVED',
        'REJECTED',
        'READY_FOR_DISBURSEMENT',
        'DISBURSED',
        'ACTIVE',
        'OVERDUE',
        'CLOSED',
      ],
      default: 'APPLIED',
    },
    foVerifiedDate: String,
    bmApprovedDate: String,
    accountantVerifiedDate: String,
    remarks: String,
  },
  baseSchemaOptions
)

export const LoanApplication = mongoose.models.LoanApplication || mongoose.model('LoanApplication', LoanApplicationSchema)
