import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const GroupSchema = new mongoose.Schema(
  {
    groupId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    centreId: { type: String, required: true, index: true },
    centreName: { type: String, required: true },
    branchId: { type: String, required: true, index: true },
    branchName: { type: String, required: true },
    groupLeaderId: String,
    groupLeaderName: String,
    membersCount: { type: Number, default: 0 },
    formationDate: String,
    collectionDay: String,
    fieldOfficerId: { type: String, required: true, index: true },
    fieldOfficerName: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  baseSchemaOptions
)

GroupSchema.index({ centreId: 1, groupId: 1 })
GroupSchema.index({ branchId: 1 })
GroupSchema.index({ fieldOfficerId: 1 })
GroupSchema.index({ status: 1 })

export const Group = mongoose.models.Group || mongoose.model('Group', GroupSchema)
