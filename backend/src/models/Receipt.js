import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const ReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, index: true },
    foundationName: { type: String, default: 'Etyon Foundation' },
    tagline: String,
    registrationNumber: String,
    address: String,
    contactNumber: String,
    email: String,
    receiptFooter: String,
    customerId: { type: String, required: true },
    customerName: { type: String, required: true },
    loanCode: { type: String, required: true },
    installmentNumber: { type: Number, required: true },
    amount: { type: Number, required: true },
    paymentMode: { type: String, required: true },
    utrNumber: String,
    collectionDate: { type: String, required: true },
    collectedByName: { type: String, default: 'Field Officer' },
    branchName: { type: String, default: 'Patna Main Branch' },
    remarks: String,
  },
  baseSchemaOptions
)

export const Receipt = mongoose.models.Receipt || mongoose.model('Receipt', ReceiptSchema)
