import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const CustomerDocumentSchema = new mongoose.Schema(
  {
    customerId: String,
    name: { type: String, required: true },
    type: {
      type: String,
      default: 'Other',
    },
    fileUrl: String,
    fileName: String,
    uploadDate: String,
    uploadedBy: String,
    verificationStatus: { type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED'], default: 'PENDING' },
    notes: String,
  },
  { _id: true, id: true }
)

const CustomerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    photoUrl: { type: String, default: '' },
    fatherSpouseName: String,
    dob: String,
    age: Number,
    gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], default: 'FEMALE' },
    address: { type: String, required: true },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    stateId: { type: String, default: '', index: true },
    stateName: { type: String, default: '' },
    districtId: { type: String, default: '', index: true },
    districtName: { type: String, default: '' },
    blockId: { type: String, default: '', index: true },
    blockName: { type: String, default: '' },
    pincode: { type: String, default: '' },
    mobileNumber: { type: String, required: true, index: true },
    alternateNumber: String,

    // KYC
    aadhaarNumber: { type: String, required: true, unique: true, index: true },
    panNumber: { type: String, index: true },
    voterId: String,
    kycStatus: { type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED'], default: 'PENDING' },

    // Bank
    bankName: String,
    accountNumber: String,
    ifsc: String,
    accountHolderName: String,

    // Organization
    branchId: { type: String, index: true },
    branchName: { type: String },
    centreId: { type: String, default: '', index: true },
    centreName: { type: String, default: '' },
    groupId: { type: String, default: '', index: true },
    groupName: { type: String, default: '' },
    groupLeaderName: String,
    fieldOfficerId: { type: String, default: '', index: true },
    fieldOfficerName: { type: String, default: '' },

    // Metadata
    referenceTicketNumber: { type: String, required: true, unique: true },
    registrationDate: { type: String, required: true },
    remarks: String,
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'PENDING_KYC'], default: 'PENDING_KYC' },
    documents: [CustomerDocumentSchema],
  },
  baseSchemaOptions
)

CustomerSchema.index({ branchId: 1, centreId: 1, groupId: 1 })
CustomerSchema.index({ centreId: 1 })
CustomerSchema.index({ groupId: 1 })
CustomerSchema.index({ status: 1, kycStatus: 1 })

export const Customer = mongoose.models.Customer || mongoose.model('Customer', CustomerSchema)
