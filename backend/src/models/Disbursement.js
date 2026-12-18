import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const DisbursementSchema = new mongoose.Schema(
  {
    disbursementId: { type: String, required: true, unique: true, index: true },
    loanCode: { type: String, required: true, index: true },
    applicationNumber: String,
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    fieldOfficerName: String,
    branchManagerName: String,
    bankName: String,
    accountNumber: String,
    ifsc: String,
    loanAmount: { type: Number, required: true },
    paymentMode: {
      type: String,
      enum: ['NEFT', 'RTGS', 'IMPS', 'CHEQUE', 'CASH'],
      default: 'NEFT',
    },
    utrNumber: { type: String, default: '' },
    date: { type: String, required: true },
    time: String,
    status: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'READY', 'DISBURSED', 'FAILED'],
      default: 'DISBURSED',
    },
    remarks: String,
  },
  baseSchemaOptions
)

export const Disbursement = mongoose.models.Disbursement || mongoose.model('Disbursement', DisbursementSchema)
