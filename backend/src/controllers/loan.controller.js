import { LoanApplication, LoanMaster, Disbursement, Customer, LoanProduct, User } from '../models/index.js'
import {
  generateApplicationNumber,
  generateLoanCode,
  generateDisbursementId,
} from '../services/idGenerator.service.js'
import { calculateLoanSchedule } from '../services/loanCalculator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr, getTimeStr, applyDateRangeFilter } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

export async function getApplications(request, reply) {
  const {
    status,
    loanProduct,
    centreName,
    centreId,
    groupName,
    groupId,
    branchName,
    branchId,
    customerId,
    fieldOfficerId,
    frequency,
    search,
    fromDate,
    toDate,
  } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (status && status !== 'ALL' && status !== 'all') {
    if (status.includes(',')) {
      query.status = { $in: status.split(',').map((s) => s.trim()) }
    } else {
      query.status = status
    }
  }
  if (loanProduct && loanProduct !== 'ALL' && loanProduct !== 'all') query.loanProduct = loanProduct
  if (centreName && centreName !== 'ALL' && centreName !== 'all') query.centreName = centreName
  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (groupName && groupName !== 'ALL' && groupName !== 'all') query.groupName = groupName
  if (groupId && groupId !== 'ALL' && groupId !== 'all') query.groupId = groupId
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId
  if (customerId && customerId !== 'ALL' && customerId !== 'all') query.customerId = customerId
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  if (frequency && frequency !== 'ALL' && frequency !== 'all') query.frequency = frequency
  applyDateRangeFilter(query, 'applicationDate', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { applicationNumber: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { customerId: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
      { centreName: { $regex: s, $options: 'i' } },
      { groupName: { $regex: s, $options: 'i' } },
      { fieldOfficerName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    LoanApplication,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function applyLoan(request, reply) {
  const data = enforceBranchCreation(request, request.body)

  if (data.customerId) {
    const customer = await Customer.findOne({
      $or: [{ customerId: data.customerId }, { _id: data.customerId.match(/^[0-9a-fA-F]{24}$/) ? data.customerId : null }],
    })
    if (customer) {
      if (!assertBranchAccess(request, reply, customer, 'Customer')) return
      data.customerId = customer.customerId
      data.customerName = customer.fullName
      data.branchId = customer.branchId
      data.branchName = customer.branchName
      data.centreId = customer.centreId
      data.centreName = customer.centreName
      data.groupId = customer.groupId
      data.groupName = customer.groupName
      data.fieldOfficerId = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.employeeId || request.user?.id)
        : (data.fieldOfficerId || customer.fieldOfficerId || request.user?.employeeId)
      data.fieldOfficerName = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.name || 'Field Officer')
        : (data.fieldOfficerName || customer.fieldOfficerName || request.user?.name)
    }
  }

  if (!data.productId && !data.loanProduct) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'Select an active system loan product.',
    })
  }

  const product = await LoanProduct.findOne({
    status: 'ACTIVE',
    $or: [
      ...(data.productId ? [{ productId: data.productId }] : []),
      ...(data.loanProduct ? [{ name: data.loanProduct }, { code: String(data.loanProduct).toUpperCase() }] : []),
    ],
  })
  if (!product) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'That loan product is not active. Branches can only give products created at system level.',
    })
  }

  const amount = Number(data.requestedAmount)
  if (amount < product.minAmount || amount > product.maxAmount) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: `Amount must be between ${product.minAmount} and ${product.maxAmount} for ${product.name}.`,
    })
  }
  if (!(product.supportedFrequencies || []).includes(data.frequency)) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: `${product.name} does not allow ${data.frequency} collection.`,
    })
  }

  data.productId = product.productId
  data.loanProduct = product.name
  data.interestRate = product.interestRate
  data.interestType = product.interestMethod
  delete data.applicationNumber
  delete data.status

  if (!data.branchId) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'This customer has no branch. Assign a branch, centre and group before applying.',
    })
  }

  const applicationNumber = await generateApplicationNumber()

  const app = new LoanApplication({
    ...data,
    applicationNumber,
    applicationDate: data.applicationDate || getTodayDateStr(),
    status: 'APPLIED',
  })
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Origination',
    action: 'Submit Application',
    recordId: applicationNumber,
    remarks: `Applied for ₹${data.requestedAmount} for ${data.customerName} in ${data.branchName}`,
  })

  return reply.status(201).send(app)
}

export async function foVerify(request, reply) {
  const { id } = request.params
  const { remarks } = request.body || {}

  const app = await LoanApplication.findOne({
    $or: [{ applicationNumber: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan application not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  app.status = 'FO_VERIFIED'
  app.foVerifiedDate = getTodayDateStr()
  if (remarks) app.remarks = remarks
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Verification',
    action: 'FO Field Verification',
    recordId: app.applicationNumber,
    remarks: `Field verification completed by ${request.user?.name || 'FO'}. Remarks: ${remarks || 'None'}`,
  })

  return reply.send(app)
}

export async function bmApprove(request, reply) {
  const { id } = request.params
  const { remarks } = request.body || {}

  const app = await LoanApplication.findOne({
    $or: [{ applicationNumber: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan application not found' })

  // Cross-branch isolation check: BM can only approve loans in their own branch!
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  app.status = 'BM_APPROVED'
  app.bmApprovedDate = getTodayDateStr()
  if (remarks) app.remarks = remarks
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Approval',
    action: 'Branch Manager Approve',
    recordId: app.applicationNumber,
    remarks: `Approved by BM ${request.user?.name || 'Manager'} of ${app.branchName}. Remarks: ${remarks || 'Approved'}`,
  })

  return reply.send(app)
}

export async function bmReject(request, reply) {
  const { id } = request.params
  const { remarks } = request.body || {}

  const app = await LoanApplication.findOne({
    $or: [{ applicationNumber: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan application not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  app.status = 'REJECTED'
  app.remarks = remarks || 'Rejected by Branch Manager'
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Approval',
    action: 'Branch Manager Reject',
    recordId: app.applicationNumber,
    remarks: `Rejected by BM ${request.user?.name || 'Manager'}. Reason: ${remarks}`,
  })

  return reply.send(app)
}

export async function accountantVerify(request, reply) {
  const { id } = request.params
  const { remarks } = request.body || {}

  const app = await LoanApplication.findOne({
    $or: [{ applicationNumber: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan application not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  app.status = 'READY_FOR_DISBURSEMENT'
  app.accountantVerifiedDate = getTodayDateStr()
  if (remarks) app.remarks = remarks
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Accountant Clearance',
    action: 'Bank Verification',
    recordId: app.applicationNumber,
    remarks: `Bank details verified by Accountant ${request.user?.name || 'Accountant'}. Remarks: ${remarks || 'Verified'}`,
  })

  return reply.send(app)
}

export async function disburseLoan(request, reply) {
  const data = request.body || {}
  const { appId, paymentMode = 'NEFT', utrNumber = '', remarks = '' } = data

  const app = await LoanApplication.findOne({
    $or: [{ applicationNumber: appId }, { _id: appId.match(/^[0-9a-fA-F]{24}$/) ? appId : null }],
  })

  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan application not found' })

  // Cross-branch isolation check: Accountant can only disburse loans in their own branch!
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  const customer = await Customer.findOne({ customerId: app.customerId })
  if (!customer?.bankName || !customer?.accountNumber || !customer?.ifsc) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'Customer bank name, account number and IFSC must be saved before disbursement.',
    })
  }
  if (!app.branchId) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'This application has no branch.',
    })
  }
  const loanCode = await generateLoanCode()
  const disbursementId = await generateDisbursementId()

  const {
    totalInstallments,
    totalInterest,
    totalPayable,
    emiAmount,
    schedule,
    disbursementDate,
    nextDueDate,
  } = calculateLoanSchedule({
    loanAmount: app.requestedAmount,
    interestRate: app.interestRate || 24,
    tenureMonths: app.tenureMonths || 12,
    frequency: app.frequency || 'WEEKLY',
  })

  // Create Disbursement
  const disbursement = new Disbursement({
    disbursementId,
    loanCode,
    applicationNumber: app.applicationNumber,
    customerId: app.customerId,
    customerName: app.customerName,
    branchId: app.branchId,
    branchName: app.branchName,
    fieldOfficerName: app.fieldOfficerName || '',
    branchManagerName: request.user?.name || '',
    bankName: customer.bankName,
    accountNumber: customer.accountNumber,
    ifsc: customer.ifsc,
    loanAmount: app.requestedAmount,
    paymentMode,
    utrNumber,
    date: disbursementDate,
    time: getTimeStr(),
    status: 'DISBURSED',
    remarks,
  })
  await disbursement.save()

  // Create LoanMaster
  const loanMaster = new LoanMaster({
    loanCode,
    applicationNumber: app.applicationNumber,
    customerId: app.customerId,
    customerName: app.customerName,
    branchId: app.branchId,
    branchName: app.branchName,
    centreId: app.centreId || '',
    centreName: app.centreName || '',
    groupId: app.groupId || '',
    groupName: app.groupName || '',
    fieldOfficerId: app.fieldOfficerId || '',
    fieldOfficerName: app.fieldOfficerName || '',
    loanProduct: app.loanProduct || 'Micro Enterprise Loan (MEL)',
    loanAmount: app.requestedAmount,
    interestRate: app.interestRate || 24,
    interestType: app.interestType || 'FLAT',
    interestAmount: totalInterest,
    totalPayable,
    loanDate: app.applicationDate || disbursementDate,
    disbursementDate,
    emiAmount,
    frequency: app.frequency || 'WEEKLY',
    tenure: totalInstallments,
    totalInstallments,
    paidInstallments: 0,
    pendingInstallments: totalInstallments,
    paidAmount: 0,
    outstanding: totalPayable,
    nextDueDate,
    status: 'ACTIVE',
    schedule,
  })
  await loanMaster.save()

  // Update application status
  app.status = 'DISBURSED'
  await app.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Disbursement',
    action: 'Disburse Loan',
    recordId: disbursementId,
    remarks: `Disbursed ₹${app.requestedAmount} for ${app.customerName} in ${app.branchName}. Generated Loan Code: ${loanCode}`,
  })

  return reply.status(201).send({ disbursement, loan: loanMaster })
}

export async function getActiveLoans(request, reply) {
  const {
    status,
    loanProduct,
    centreName,
    centreId,
    groupName,
    groupId,
    branchName,
    branchId,
    customerId,
    fieldOfficerId,
    search,
    fromDate,
    toDate,
  } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (status && status !== 'ALL' && status !== 'all') {
    if (status.includes(',')) {
      query.status = { $in: status.split(',').map((s) => s.trim()) }
    } else {
      query.status = status
    }
  }
  if (loanProduct && loanProduct !== 'ALL' && loanProduct !== 'all') query.loanProduct = loanProduct
  if (centreName && centreName !== 'ALL' && centreName !== 'all') query.centreName = centreName
  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (groupName && groupName !== 'ALL' && groupName !== 'all') query.groupName = groupName
  if (groupId && groupId !== 'ALL' && groupId !== 'all') query.groupId = groupId
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId
  if (customerId && customerId !== 'ALL' && customerId !== 'all') query.customerId = customerId
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  applyDateRangeFilter(query, 'loanDate', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { loanCode: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { customerId: { $regex: s, $options: 'i' } },
      { applicationNumber: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
      { centreName: { $regex: s, $options: 'i' } },
      { groupName: { $regex: s, $options: 'i' } },
      { fieldOfficerName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    LoanMaster,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

function objectIdOrNull(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) ? id : null
}

export async function getLoanById(request, reply) {
  const { id } = request.params
  const oid = objectIdOrNull(id)
  const loan = await LoanMaster.findOne({
    $or: [
      { loanCode: id },
      { applicationNumber: id },
      ...(oid ? [{ _id: oid }] : []),
    ],
  })

  if (loan) {
    if (!assertBranchAccess(request, reply, loan, 'Loan')) return
    return reply.send(loan)
  }

  const app = await LoanApplication.findOne({
    $or: [
      { applicationNumber: id },
      ...(oid ? [{ _id: oid }] : []),
    ],
  })
  if (!app) return reply.status(404).send({ error: 'NotFound', message: 'Loan not found' })
  if (!assertBranchAccess(request, reply, app, 'Loan Application')) return

  const calc = calculateLoanSchedule({
    loanAmount: app.requestedAmount,
    interestRate: app.interestRate || 24,
    tenureMonths: app.tenureMonths || 12,
    frequency: app.frequency || 'WEEKLY',
  })

  return reply.send({
    id: app.applicationNumber,
    loanCode: app.applicationNumber,
    applicationNumber: app.applicationNumber,
    customerId: app.customerId,
    customerName: app.customerName,
    branchId: app.branchId,
    branchName: app.branchName,
    centreId: app.centreId || '',
    centreName: app.centreName || '',
    groupId: app.groupId || '',
    groupName: app.groupName || '',
    loanProduct: app.loanProduct,
    loanAmount: app.requestedAmount,
    interestRate: app.interestRate,
    interestType: app.interestType,
    interestAmount: calc.totalInterest,
    totalPayable: calc.totalPayable,
    loanDate: app.applicationDate,
    disbursementDate: '',
    emiAmount: calc.emiAmount,
    frequency: app.frequency,
    tenure: calc.totalInstallments,
    totalInstallments: calc.totalInstallments,
    paidInstallments: 0,
    pendingInstallments: calc.totalInstallments,
    paidAmount: 0,
    outstanding: calc.totalPayable,
    nextDueDate: calc.nextDueDate,
    status: app.status,
    purpose: app.purpose,
    schedule: calc.schedule,
    schedulePreview: true,
  })
}

export async function getDisbursements(request, reply) {
  const { search, fromDate, toDate } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }
  applyDateRangeFilter(query, 'date', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { disbursementId: { $regex: s, $options: 'i' } },
      { loanCode: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { utrNumber: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Disbursement,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function assignFieldOfficer(request, reply) {
  const { id } = request.params
  const fieldOfficerId = String(request.body?.fieldOfficerId || '').trim()
  if (!fieldOfficerId) {
    return reply.status(400).send({ error: 'ValidationError', message: 'Select a field officer.' })
  }

  const officer = await User.findOne({
    $or: [{ employeeId: fieldOfficerId }, { _id: objectIdOrNull(fieldOfficerId) }],
    role: 'FIELD_OFFICER',
    status: 'ACTIVE',
  })
  if (!officer) {
    return reply.status(404).send({ error: 'NotFound', message: 'Field officer not found.' })
  }

  const oid = objectIdOrNull(id)
  const loan = await LoanMaster.findOne({
    $or: [{ loanCode: id }, { applicationNumber: id }, ...(oid ? [{ _id: oid }] : [])],
  })
  const app = await LoanApplication.findOne({
    $or: [
      { applicationNumber: id },
      ...(loan?.applicationNumber ? [{ applicationNumber: loan.applicationNumber }] : []),
      ...(oid ? [{ _id: oid }] : []),
    ],
  })

  const target = loan || app
  if (!target) {
    return reply.status(404).send({ error: 'NotFound', message: 'Loan or application not found.' })
  }
  if (!assertBranchAccess(request, reply, target, 'Loan')) return

  if (officer.branchId && target.branchId && officer.branchId !== target.branchId) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'Field officer must belong to the same branch as this loan.',
    })
  }

  const patch = {
    fieldOfficerId: officer.employeeId,
    fieldOfficerName: officer.name,
  }

  if (loan) {
    Object.assign(loan, patch)
    await loan.save()
  }
  if (app) {
    Object.assign(app, patch)
    await app.save()
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Loan Assignment',
    action: 'Assign Field Officer',
    recordId: loan?.loanCode || app?.applicationNumber,
    remarks: `Assigned ${officer.name} to ${loan?.loanCode || app?.applicationNumber}`,
  })

  return reply.send(loan || app)
}
