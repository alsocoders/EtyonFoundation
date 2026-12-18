import { ProductCategory, LoanProduct, LoanMaster } from '../models/index.js'
import { recordAudit } from '../services/audit.service.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

// ========================
// CATEGORIES CONTROLLER
// ========================

export async function getAllCategories(request, reply) {
  const { status, search } = request.query || {}
  const match = {}

  if (status && status !== 'ALL') {
    match.status = status
  }
  if (search) {
    match.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ]
  }

  // Aggregation pipeline for category list with product count
  const baseStages = [
    { $match: match },
    {
      $lookup: {
        from: 'loanproducts',
        localField: 'categoryId',
        foreignField: 'categoryId',
        as: 'products',
      },
    },
    {
      $addFields: {
        productCount: { $size: '$products' },
      },
    },
    { $project: { products: 0 } },
  ]

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    ProductCategory,
    baseStages,
    paginationParams
  )

  return sendPaginatedResponse(reply, result, request)
}

export async function createCategory(request, reply) {
  const { name, code, description, status } = request.body
  const cleanCode = (code || name.slice(0, 4)).trim().toUpperCase()

  const existing = await ProductCategory.findOne({
    $or: [{ code: cleanCode }, { name: name.trim() }],
  })
  if (existing) {
    return reply.status(409).send({
      error: 'Conflict',
      message: 'Category with this name or code already exists',
    })
  }

  const count = await ProductCategory.countDocuments()
  const categoryId = `CAT-${String(count + 1).padStart(3, '0')}`

  const category = await ProductCategory.create({
    categoryId,
    name: name.trim(),
    code: cleanCode,
    description: description || '',
    status: status || 'ACTIVE',
  })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Create Category',
    recordId: categoryId,
    remarks: `Created product category: ${name}`,
  })

  return reply.status(201).send(category)
}

export async function updateCategory(request, reply) {
  const { id } = request.params
  const data = request.body

  const category = await ProductCategory.findOne({
    $or: [{ categoryId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!category) {
    return reply.status(404).send({ error: 'NotFound', message: 'Category not found' })
  }

  if (data.name) category.name = data.name.trim()
  if (data.code) category.code = data.code.trim().toUpperCase()
  if (data.description !== undefined) category.description = data.description
  if (data.status) category.status = data.status

  await category.save()

  // Update categoryName in products if name changed
  if (data.name) {
    await LoanProduct.updateMany(
      { categoryId: category.categoryId },
      { categoryName: category.name }
    )
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Update Category',
    recordId: category.categoryId,
    remarks: `Updated category: ${category.name}`,
  })

  return reply.send(category)
}

export async function deleteCategory(request, reply) {
  const { id } = request.params

  const category = await ProductCategory.findOne({
    $or: [{ categoryId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!category) {
    return reply.status(404).send({ error: 'NotFound', message: 'Category not found' })
  }

  const linkedProducts = await LoanProduct.countDocuments({ categoryId: category.categoryId })
  if (linkedProducts > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete category with ${linkedProducts} linked loan products. Deactivate it instead.`,
    })
  }

  await ProductCategory.deleteOne({ _id: category._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Delete Category',
    recordId: category.categoryId,
    remarks: `Deleted category: ${category.name}`,
  })

  return reply.send({ success: true, message: 'Category deleted successfully' })
}

// ========================
// LOAN PRODUCTS CONTROLLER
// ========================

export async function getAllProducts(request, reply) {
  const { categoryId, status, search } = request.query || {}
  const match = {}

  if (categoryId && categoryId !== 'ALL') {
    match.categoryId = categoryId
  }
  if (status && status !== 'ALL') {
    match.status = status
  }
  if (search) {
    match.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { categoryName: { $regex: search, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    LoanProduct,
    [{ $match: match }],
    paginationParams
  )

  return sendPaginatedResponse(reply, result, request)
}

export async function getProductById(request, reply) {
  const { id } = request.params
  const oid = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) ? id : null
  const product = await LoanProduct.findOne({
    $or: [{ productId: id }, { code: id }, ...(oid ? [{ _id: oid }] : [])],
  })
  if (!product) {
    return reply.status(404).send({ error: 'NotFound', message: 'Loan product not found' })
  }
  return reply.send(product)
}

export async function createProduct(request, reply) {
  const {
    name,
    code,
    minAmount,
    maxAmount,
    interestRate,
    interestMethod,
    defaultTenure,
    supportedFrequencies,
    supportedPaymentModes,
    processingFeePercent,
    description,
    status,
  } = request.body || {}

  if (!name || !String(name).trim()) {
    return reply.status(400).send({ error: 'ValidationError', message: 'Product name is required' })
  }

  const cleanCode = (code || name.slice(0, 4)).trim().toUpperCase()
  const existing = await LoanProduct.findOne({ code: cleanCode })
  if (existing) {
    return reply.status(409).send({ error: 'Conflict', message: 'Product with this code already exists' })
  }

  const count = await LoanProduct.countDocuments()
  const productId = `PRD-${String(count + 1).padStart(3, '0')}`

  const product = await LoanProduct.create({
    productId,
    name: name.trim(),
    code: cleanCode,
    categoryId: '',
    categoryName: '',
    minAmount: Number(minAmount) || 5000,
    maxAmount: Number(maxAmount) || 100000,
    interestRate: Number(interestRate) || 22,
    interestMethod: interestMethod || 'FLAT',
    defaultTenure: Number(defaultTenure) || 50,
    supportedFrequencies: Array.isArray(supportedFrequencies) && supportedFrequencies.length > 0
      ? supportedFrequencies
      : ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
    supportedPaymentModes: Array.isArray(supportedPaymentModes) && supportedPaymentModes.length > 0
      ? supportedPaymentModes
      : ['CASH', 'UPI', 'BANK'],
    processingFeePercent: Number(processingFeePercent) ?? 1.5,
    description: description || '',
    status: status || 'ACTIVE',
  })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Create Loan Product',
    recordId: productId,
    remarks: `Created loan product: ${name} (${cleanCode}) at ${interestRate}% rate`,
  })

  return reply.status(201).send(product)
}

export async function updateProduct(request, reply) {
  const { id } = request.params
  const data = request.body

  const product = await LoanProduct.findOne({
    $or: [{ productId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!product) {
    return reply.status(404).send({ error: 'NotFound', message: 'Loan Product not found' })
  }

  if (data.name) product.name = data.name.trim()
  if (data.code) product.code = data.code.trim().toUpperCase()
  // Category layer removed — keep legacy fields empty/unchanged
  if (data.minAmount !== undefined) product.minAmount = Number(data.minAmount)
  if (data.maxAmount !== undefined) product.maxAmount = Number(data.maxAmount)
  if (data.interestRate !== undefined) product.interestRate = Number(data.interestRate)
  if (data.interestMethod) product.interestMethod = data.interestMethod
  if (data.defaultTenure !== undefined) product.defaultTenure = Number(data.defaultTenure)
  if (data.supportedFrequencies) product.supportedFrequencies = data.supportedFrequencies
  if (data.supportedPaymentModes) product.supportedPaymentModes = data.supportedPaymentModes
  if (data.processingFeePercent !== undefined) product.processingFeePercent = Number(data.processingFeePercent)
  if (data.description !== undefined) product.description = data.description
  if (data.status) product.status = data.status

  await product.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Update Loan Product',
    recordId: product.productId,
    remarks: `Updated loan product: ${product.name}`,
  })

  return reply.send(product)
}

export async function deleteProduct(request, reply) {
  const { id } = request.params

  const product = await LoanProduct.findOne({
    $or: [{ productId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!product) {
    return reply.status(404).send({ error: 'NotFound', message: 'Loan Product not found' })
  }

  const activeLoans = await LoanMaster.countDocuments({
    loanProduct: product.name,
    status: { $in: ['ACTIVE', 'OVERDUE'] },
  })

  if (activeLoans > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete product with ${activeLoans} active running loans. Deactivate it instead.`,
    })
  }

  await LoanProduct.deleteOne({ _id: product._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Product Master',
    action: 'Delete Loan Product',
    recordId: product.productId,
    remarks: `Deleted loan product: ${product.name}`,
  })

  return reply.send({ success: true, message: 'Loan Product deleted successfully' })
}
