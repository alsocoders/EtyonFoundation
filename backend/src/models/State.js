import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const StateSchema = new mongoose.Schema(
  {
    stateId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true },
  },
  baseSchemaOptions
)

export const State = mongoose.models.State || mongoose.model('State', StateSchema)
