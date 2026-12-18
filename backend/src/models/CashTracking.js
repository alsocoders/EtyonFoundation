import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const CashTrackingSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true },
    fieldOfficerId: { type: String, required: true, index: true },
    fieldOfficerName: { type: String, required: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    openingCash: { type: Number, default: 0 },
    todayCollection: { type: Number, default: 0 },
    cashSubmitted: { type: Number, default: 0 },
    remainingCash: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['PENDING_VERIFICATION', 'VERIFIED', 'MISMATCH'],
      default: 'PENDING_VERIFICATION',
    },
    verifiedBy: String,
    verifiedAt: String,
    remarks: String,
  },
  baseSchemaOptions
)

export const CashTracking = mongoose.models.CashTracking || mongoose.model('CashTracking', CashTrackingSchema)
