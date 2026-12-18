import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { baseSchemaOptions } from './baseOptions.js'

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
    employeeId: { type: String, required: true, unique: true, index: true },
    mobile: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FIELD_OFFICER'],
      required: true,
    },
    branchId: String,
    branchName: String,
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    joiningDate: String,
  },
  baseSchemaOptions
)

UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

export const User = mongoose.models.User || mongoose.model('User', UserSchema)
