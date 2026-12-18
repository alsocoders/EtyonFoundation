import { Collection, Receipt, LoanMaster, Customer, SystemSettings } from '../models/index.js'
import { generateCollectionId, generateReceiptNumber } from '../services/idGenerator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr, applyDateRangeFilter } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess } from '../utils/branchScope.js'
import { applyPlaceFilter } from '../services/location.service.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

export async function getAllCollections(request, reply) {
  const {
    date,
    paymentMode,
    status,
    search,
    branchId,
    centreId,
    groupId,
    customerId,
    fieldOfficerId,
    stateId,
    districtId,
    blockId,
    fromDate,
    toDate,
  } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (date) query.collectionDate = date
  if (status && status !== 'ALL' && status !== 'all') query.status = status
  if (paymentMode && paymentMode !== 'ALL' && paymentMode !== 'all') {
    if (paymentMode.includes(',')) {
      query.paymentMode = { $in: paymentMode.split(',').map((p) => p.trim()) }
    } else {
      query.paymentMode = paymentMode
    }
  }
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId
  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (groupId && groupId !== 'ALL' && groupId !== 'all') query.groupId = groupId
  if (customerId && customerId !== 'ALL' && customerId !== 'all') query.customerId = customerId
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  applyPlaceFilter(query, { stateId, districtId, blockId })
  applyDateRangeFilter(query, 'collectionDate', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { collectionId: { $regex: s, $options: 'i' } },
      { receiptNumber: { $regex: s, $options: 'i' } },
      { loanCode: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { collectedByName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Collection,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function getTodaysDue(request, reply) {
  const {
    status,
    search,
    branchId,
    centreId,
    groupId,
    customerId,
    fieldOfficerId,
    stateId,
    districtId,
    blockId,
  } = request.query || {}

  const branchFilter = getBranchFilter(request)
  const loanMatch = {
    ...branchFilter,
    status: { $in: ['ACTIVE', 'OVERDUE'] },
  }
  if (!loanMatch.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') loanMatch.branchId = branchId
  if (centreId && centreId !== 'ALL' && centreId !== 'all') loanMatch.centreId = centreId
  if (groupId && groupId !== 'ALL' && groupId !== 'all') loanMatch.groupId = groupId
  if (customerId && customerId !== 'ALL' && customerId !== 'all') loanMatch.customerId = customerId
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') loanMatch.fieldOfficerId = fieldOfficerId

  const dueStatuses =
    status && status !== 'ALL' && status !== 'all'
      ? [status]
      : ['DUE', 'OVERDUE', 'PARTIAL']

  const baseStages = [
    { $match: loanMatch },
    {
      $addFields: {
        dueInstallment: {
          $arrayElemAt: [
            {
              $filter: {
                input: '$schedule',
                as: 's',
                cond: { $in: ['$$s.status', dueStatuses] },
              },
            },
            0,
          ],
        },
      },
    },
    { $match: { dueInstallment: { $ne: null } } },
    {
      $lookup: {
        from: 'customers',
        localField: 'customerId',
        foreignField: 'customerId',
        as: 'customerDoc',
      },
    },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
  ]

  const placeMatch = {}
  if (stateId && stateId !== 'ALL' && stateId !== 'all') placeMatch['customerDoc.stateId'] = stateId
  if (districtId && districtId !== 'ALL' && districtId !== 'all') placeMatch['customerDoc.districtId'] = districtId
  if (blockId && blockId !== 'ALL' && blockId !== 'all') placeMatch['customerDoc.blockId'] = blockId
  if (Object.keys(placeMatch).length) baseStages.push({ $match: placeMatch })

  if (search) {
    const s = search.trim()
    baseStages.push({
      $match: {
        $or: [
          { loanCode: { $regex: s, $options: 'i' } },
          { customerName: { $regex: s, $options: 'i' } },
          { customerId: { $regex: s, $options: 'i' } },
          { centreName: { $regex: s, $options: 'i' } },
          { groupName: { $regex: s, $options: 'i' } },
          { branchName: { $regex: s, $options: 'i' } },
          { fieldOfficerName: { $regex: s, $options: 'i' } },
        ],
      },
    })
  }

  baseStages.push({
    $addFields: {
      id: {
        $concat: ['$loanCode', '-', { $toString: '$dueInstallment.installmentNumber' }],
      },
      installment: '$dueInstallment',
      amountDue: {
        $ifNull: ['$dueInstallment.pendingAmount', '$dueInstallment.totalDue'],
      },
      status: '$dueInstallment.status',
      dueDate: '$dueInstallment.dueDate',
      stateId: { $ifNull: ['$customerDoc.stateId', ''] },
      districtId: { $ifNull: ['$customerDoc.districtId', ''] },
      blockId: { $ifNull: ['$customerDoc.blockId', ''] },
      loan: {
        loanCode: '$loanCode',
        customerId: '$customerId',
        customerName: '$customerName',
        centreName: '$centreName',
        groupName: '$groupName',
        schedule: '$schedule',
      },
    },
  })

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(LoanMaster, baseStages, {
    ...paginationParams,
    sort: { dueDate: 1, loanCode: 1 },
  })

  const sumStages = [
    ...baseStages,
    { $group: { _id: null, totalDue: { $sum: '$amountDue' } } },
  ]
  const sumRows = await LoanMaster.aggregate(sumStages)
  const totalDue = sumRows[0]?.totalDue || 0

  if (request.query?.paginate === 'false' || request.query?.all === 'true') {
    return reply.send(result.items)
  }
  return reply.send({ ...result, summary: { totalDue } })
}

export async function collectEMI(request, reply) {
  const data = request.body

  const loan = await LoanMaster.findOne({ loanCode: data.loanCode })
  if (!loan) return reply.status(404).send({ error: 'NotFound', message: 'Active loan not found' })

  // Cross-branch isolation check: operator can only collect EMI for loans in their branch
  if (!assertBranchAccess(request, reply, loan, 'Loan Master')) return

  if (!loan.branchId) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'This loan has no branch, so collection cannot be saved.',
    })
  }
  if (data.paymentMode && data.paymentMode !== 'CASH' && !String(data.utrNumber || '').trim()) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'UTR / Transaction reference is required for digital payments.',
    })
  }
  if (data.utrNumber && String(data.utrNumber).trim()) {
    const duplicate = await Collection.findOne({ utrNumber: String(data.utrNumber).trim() })
    if (duplicate) {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'Duplicate transaction reference detected.',
      })
    }
  }

  const collectionId = await generateCollectionId()
  const receiptNumber = await generateReceiptNumber()
  const collectionDate = getTodayDateStr()

  const pendingAmount = Math.max(0, data.dueAmount - data.amountReceived)
  const isPartial = pendingAmount > 0

  const customer = await Customer.findOne({ customerId: loan.customerId }).lean()

  // 1. Create Collection
  const collection = new Collection({
    collectionId,
    loanCode: data.loanCode,
    customerId: loan.customerId,
    customerName: loan.customerName,
    installmentNumber: data.installmentNumber,
    dueAmount: data.dueAmount,
    amountReceived: data.amountReceived,
    pendingAmount,
    paymentMode: data.paymentMode || 'CASH',
    utrNumber: data.utrNumber || '',
    collectionDate,
    collectedById: request.user?.employeeId || 'SYSTEM',
    collectedByName: request.user?.name || 'Field Officer',
    branchId: loan.branchId,
    branchName: loan.branchName,
    centreId: loan.centreId || customer?.centreId || '',
    centreName: loan.centreName || customer?.centreName || '',
    groupId: loan.groupId || customer?.groupId || '',
    groupName: loan.groupName || customer?.groupName || '',
    fieldOfficerId: loan.fieldOfficerId || customer?.fieldOfficerId || '',
    fieldOfficerName: loan.fieldOfficerName || customer?.fieldOfficerName || '',
    stateId: customer?.stateId || '',
    districtId: customer?.districtId || '',
    blockId: customer?.blockId || '',
    status: isPartial ? 'PARTIAL' : 'VERIFIED',
    receiptNumber,
    remarks: data.remarks || '',
  })
  await collection.save()

  const org = await SystemSettings.findOne().lean()

  // 2. Create Receipt
  const receipt = new Receipt({
    receiptNumber,
    foundationName: org?.foundationName || 'Etyon Foundation',
    tagline: org?.tagline || '',
    registrationNumber: org?.registrationNumber || '',
    address: org?.address || '',
    contactNumber: org?.contactNumber || '',
    email: org?.email || '',
    receiptFooter: org?.receiptFooter || '',
    customerId: loan.customerId,
    customerName: loan.customerName,
    loanCode: data.loanCode,
    installmentNumber: data.installmentNumber,
    amount: data.amountReceived,
    paymentMode: data.paymentMode || 'CASH',
    utrNumber: data.utrNumber || '',
    collectionDate,
    collectedByName: request.user?.name || 'Field Officer',
    branchName: loan.branchName,
    remarks: data.remarks || '',
  })
  await receipt.save()

  // 3. Update LoanMaster schedule & outstanding balance
  loan.paidAmount = (loan.paidAmount || 0) + data.amountReceived
  loan.outstanding = Math.max(0, (loan.outstanding || 0) - data.amountReceived)

  const scheduleItem = loan.schedule.find(
    (s) => s.installmentNumber === Number(data.installmentNumber)
  )

  if (scheduleItem) {
    scheduleItem.paidAmount = (scheduleItem.paidAmount || 0) + data.amountReceived
    scheduleItem.pendingAmount = Math.max(0, scheduleItem.totalDue - scheduleItem.paidAmount)
    scheduleItem.status = scheduleItem.pendingAmount === 0 ? 'PAID' : 'PARTIAL'
    scheduleItem.paymentDate = collectionDate
    scheduleItem.receiptNumber = receiptNumber
    scheduleItem.paymentMode = data.paymentMode
    scheduleItem.utr = data.utrNumber || ''
  }

  const fullyPaidCount = loan.schedule.filter((s) => s.status === 'PAID').length
  loan.paidInstallments = fullyPaidCount
  loan.pendingInstallments = Math.max(0, loan.totalInstallments - fullyPaidCount)

  const nextDue = loan.schedule.find((s) => s.status !== 'PAID')
  if (nextDue) {
    loan.nextDueDate = nextDue.dueDate
    if (nextDue.status === 'UPCOMING') nextDue.status = 'DUE'
  } else {
    loan.status = 'CLOSED'
  }

  await loan.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'EMI Collection',
    action: 'Collect EMI',
    recordId: collectionId,
    remarks: `Collected ₹${data.amountReceived} for loan ${data.loanCode} (${loan.customerName}) via ${data.paymentMode} in ${loan.branchName}. Receipt: ${receiptNumber}`,
  })

  return reply.status(201).send({ collection, receipt, loan })
}

export async function getAllReceipts(request, reply) {
  const { search } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = {}
  if (branchFilter.branchId) {
    // Receipts store branchName
    const userBranchName = request.user?.branchName
    if (userBranchName) query.branchName = userBranchName
  }

  if (search) {
    const s = search.trim()
    query.$or = [
      { receiptNumber: { $regex: s, $options: 'i' } },
      { loanCode: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { collectedByName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Receipt,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function getReceiptByNumber(request, reply) {
  const { receiptNumber } = request.params
  const receipt = await Receipt.findOne({ receiptNumber })
  if (!receipt) return reply.status(404).send({ error: 'NotFound', message: 'Receipt not found' })

  if (request.user?.role !== 'SUPER_ADMIN') {
    const userBranchName = request.user?.branchName
    if (userBranchName && receipt.branchName && receipt.branchName !== userBranchName) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Access denied. This receipt belongs to a different branch.',
      })
    }
  }

  return reply.send(receipt)
}
