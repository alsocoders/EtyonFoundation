import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const CentreSchema = new mongoose.Schema(
  {
    centreId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    collectionDay: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      default: 'Monday',
    },
    collectionFrequency: {
      type: String,
      enum: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
      default: 'WEEKLY',
    },
    fieldOfficerId: { type: String, required: true, index: true },
    fieldOfficerName: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    remarks: String,
    address: { type: String, default: '' },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    stateId: { type: String, default: '', index: true },
    stateName: { type: String, default: '' },
    districtId: { type: String, default: '', index: true },
    districtName: { type: String, default: '' },
    blockId: { type: String, default: '', index: true },
    blockName: { type: String, default: '' },
    pincode: { type: String, default: '' },
    totalGroups: { type: Number, default: 0 },
    totalMembers: { type: Number, default: 0 },
  },
  baseSchemaOptions
)

CentreSchema.index({ branchId: 1, centreId: 1 })
CentreSchema.index({ fieldOfficerId: 1 })
CentreSchema.index({ status: 1 })

export const Centre = mongoose.models.Centre || mongoose.model('Centre', CentreSchema)
