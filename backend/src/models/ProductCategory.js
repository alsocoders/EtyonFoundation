import mongoose from 'mongoose'
import { baseSchemaOptions } from './baseOptions.js'

const ProductCategorySchema = new mongoose.Schema(
  {
    categoryId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
      index: true,
    },
  },
  baseSchemaOptions
)

export const ProductCategory =
  mongoose.models.ProductCategory || mongoose.model('ProductCategory', ProductCategorySchema)
