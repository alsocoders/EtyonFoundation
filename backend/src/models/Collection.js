import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const CollectionSchema = new mongoose.Schema(
  {
    collectionId: { type: String, required: true, unique: true, index: true },
    loanCode: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    installmentNumber: { type: Number, required: true },
    dueAmount: { type: Number, required: true },
    amountReceived: { type: Number, required: true },
    pendingAmount: { type: Number, default: 0 },
    paymentMode: {
      type: String,
      enum: ['CASH', 'UPI', 'BANK', 'CHEQUE'],
      default: 'CASH',
    },
    utrNumber: String,
    collectionDate: { type: String, required: true },
    collectedById: { type: String, default: 'SYSTEM', index: true },
    collectedByName: { type: String, default: 'Staff Collector' },
    branchId: { type: String, default: 'br-patna', index: true },
    branchName: { type: String, default: 'Patna Main Branch' },
    centreId: { type: String, default: '', index: true },
    centreName: { type: String, default: '' },
    groupId: { type: String, default: '', index: true },
    groupName: { type: String, default: '' },
    fieldOfficerId: { type: String, default: '', index: true },
    fieldOfficerName: { type: String, default: '' },
    stateId: { type: String, default: '', index: true },
    districtId: { type: String, default: '', index: true },
    blockId: { type: String, default: '', index: true },
    status: {
      type: String,
      enum: ['FULL', 'PARTIAL', 'PENDING_VERIFICATION', 'VERIFIED'],
      default: 'VERIFIED',
    },
    receiptNumber: { type: String, required: true, unique: true, index: true },
    remarks: String,
  },
  baseSchemaOptions
)

export const Collection = mongoose.models.Collection || mongoose.model('Collection', CollectionSchema)
