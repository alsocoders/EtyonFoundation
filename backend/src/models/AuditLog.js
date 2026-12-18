import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const AuditLogSchema = new mongoose.Schema(
  {
    userId: String,
    userName: String,
    role: String,
    module: { type: String, required: true },
    action: { type: String, required: true },
    recordId: String,
    date: { type: String, required: true },
    time: { type: String, required: true },
    oldValue: String,
    newValue: String,
    remarks: String,
  },
  baseSchemaOptions
)

export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema)
