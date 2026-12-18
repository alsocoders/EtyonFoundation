import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const ReconciliationSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    fieldOfficerCollection: { type: Number, default: 0 },
    branchReceived: { type: Number, default: 0 },
    bankDeposit: { type: Number, default: 0 },
    onlinePayment: { type: Number, default: 0 },
    expectedAmount: { type: Number, default: 0 },
    actualAmount: { type: Number, default: 0 },
    difference: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['MATCHED', 'PENDING', 'MISMATCH'],
      default: 'MATCHED',
    },
    remarks: String,
  },
  baseSchemaOptions
)

export const Reconciliation = mongoose.models.Reconciliation || mongoose.model('Reconciliation', ReconciliationSchema)
