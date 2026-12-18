import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const BlockSchema = new mongoose.Schema(
  {
    blockId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    stateId: { type: String, required: true, index: true },
    stateName: { type: String, required: true },
    districtId: { type: String, required: true, index: true },
    districtName: { type: String, required: true },
    pincode: { type: String, default: '' },
  },
  baseSchemaOptions
)

BlockSchema.index({ districtId: 1, name: 1 }, { unique: true })

export const Block = mongoose.models.Block || mongoose.model('Block', BlockSchema)
