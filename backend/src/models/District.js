import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const DistrictSchema = new mongoose.Schema(
  {
    districtId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    stateId: { type: String, required: true, index: true },
    stateName: { type: String, required: true },
  },
  baseSchemaOptions
)

DistrictSchema.index({ stateId: 1, name: 1 }, { unique: true })

export const District = mongoose.models.District || mongoose.model('District', DistrictSchema)
