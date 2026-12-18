import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const BankDepositSchema = new mongoose.Schema(
  {
    depositId: { type: String, required: true, unique: true, index: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    accountantId: { type: String, required: true },
    accountantName: { type: String, required: true },
    depositAmount: { type: Number, required: true },
    bankName: { type: String, required: true },
    depositDate: { type: String, required: true },
    slipNumber: { type: String, required: true },
    utrReferenceNumber: { type: String, required: true },
    relatedCashCollection: String,
    status: {
      type: String,
      enum: ['PENDING', 'DEPOSITED', 'VERIFIED', 'MISMATCH'],
      default: 'DEPOSITED',
    },
    remarks: String,
  },
  baseSchemaOptions
)

export const BankDeposit = mongoose.models.BankDeposit || mongoose.model('BankDeposit', BankDepositSchema)
