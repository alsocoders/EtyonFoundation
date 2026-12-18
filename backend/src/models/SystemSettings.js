import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const SystemSettingsSchema = new mongoose.Schema(
  {
    foundationName: { type: String, default: 'Etyon Foundation' },
    tagline: { type: String, default: 'Empowering Communities Through Microfinance' },
    registrationNumber: { type: String, default: 'U65999BR2023NPL061234' },
    address: { type: String, default: 'Holding No. 42, Fraser Road, Patna, Bihar - 800001' },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    stateId: { type: String, default: '' },
    stateName: { type: String, default: '' },
    districtId: { type: String, default: '' },
    districtName: { type: String, default: '' },
    blockId: { type: String, default: '' },
    blockName: { type: String, default: '' },
    pincode: { type: String, default: '' },
    contactNumber: { type: String, default: '+91 612 2233445' },
    email: { type: String, default: 'info@etyonfoundation.org' },
    receiptFooter: { type: String, default: 'This is a computer generated receipt authorized by Etyon Foundation.' },
    minAnnualInterestRate: { type: Number, default: 20 },
    supportedFrequencies: {
      type: [String],
      default: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
    },
    // Credentials & Gateways
    paymentGateways: {
      upiId: { type: String, default: 'etyon@icici' },
      merchantName: { type: String, default: 'Etyon Foundation' },
      provider: { type: String, default: 'ICICI Bank / Razorpay' },
      accountName: { type: String, default: 'Etyon Microfinance Foundation' },
      accountNumber: { type: String, default: '001205001234' },
      ifsc: { type: String, default: 'ICIC0000012' },
      qrEnabled: { type: Boolean, default: true },
    },
  },
  baseSchemaOptions
)

export const SystemSettings =
  mongoose.models.SystemSettings || mongoose.model('SystemSettings', SystemSettingsSchema)
