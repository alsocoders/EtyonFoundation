import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const LoanProductSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    categoryId: { type: String, default: '', index: true },
    categoryName: { type: String, default: '' },
    minAmount: { type: Number, required: true, default: 5000 },
    maxAmount: { type: Number, required: true, default: 100000 },
    interestRate: { type: Number, required: true, default: 22 }, // Admin defined % per annum
    interestMethod: {
      type: String,
      enum: ['FLAT', 'REDUCING'],
      default: 'FLAT',
    },
    defaultTenure: { type: Number, required: true, default: 50 }, // in weeks or months
    supportedFrequencies: {
      type: [String],
      enum: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
      default: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
    },
    supportedPaymentModes: {
      type: [String],
      enum: ['CASH', 'UPI', 'BANK', 'CHEQUE'],
      default: ['CASH', 'UPI', 'BANK'],
    },
    processingFeePercent: { type: Number, default: 1.5 },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
      index: true,
    },
  },
  baseSchemaOptions
)

export const LoanProduct =
  mongoose.models.LoanProduct || mongoose.model('LoanProduct', LoanProductSchema)
