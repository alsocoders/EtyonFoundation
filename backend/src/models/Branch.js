import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const BranchSchema = new mongoose.Schema(
  {
    branchId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    district: { type: String, required: true },
    state: { type: String, default: 'Bihar' },
    address: String,
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    stateId: { type: String, default: '', index: true },
    stateName: { type: String, default: '' },
    districtId: { type: String, default: '', index: true },
    districtName: { type: String, default: '' },
    blockId: { type: String, default: '', index: true },
    blockName: { type: String, default: '' },
    pincode: { type: String, default: '' },
    contactNumber: String,
    email: String,
    managerName: String,
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    openedDate: String,
  },
  baseSchemaOptions
)

export const Branch = mongoose.models.Branch || mongoose.model('Branch', BranchSchema)
