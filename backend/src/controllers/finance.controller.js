import { CashTracking, BankDeposit, Reconciliation, Collection } from '../models/index.js'
import { generateDepositId } from '../services/idGenerator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr, applyDateRangeFilter } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

// --- CASH TRACKING ---
export async function getCashTrackings(request, reply) {
  const { date, search } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (date) query.date = date

  if (search) {
    const s = search.trim()
    query.$or = [
      { fieldOfficerName: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
      { remarks: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    CashTracking,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createCashTracking(request, reply) {
  const data = enforceBranchCreation(request, request.body)
  const record = new CashTracking(data)
  await record.save()
  return reply.status(201).send(record)
}

export async function verifyCashTracking(request, reply) {
  const { id } = request.params
  const { status, verifiedBy, remarks, cashSubmitted } = request.body

  const record = await CashTracking.findById(id)
  if (!record) return reply.status(404).send({ error: 'NotFound', message: 'Record not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, record, 'Cash Handover')) return

  record.status = status
  record.verifiedBy = verifiedBy || request.user?.name || 'Accountant'
  record.verifiedAt = getTodayDateStr()
  if (remarks) record.remarks = remarks
  if (cashSubmitted !== undefined) record.cashSubmitted = cashSubmitted
  await record.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Cash Management',
    action: 'Verify Cash Handover',
    recordId: id,
    remarks: `Handover status: ${status} by ${record.verifiedBy} in ${record.branchName}`,
  })

  return reply.send(record)
}

export async function getBankDeposits(request, reply) {
  const { search, fromDate, toDate } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }
  applyDateRangeFilter(query, 'depositDate', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { depositId: { $regex: s, $options: 'i' } },
      { bankName: { $regex: s, $options: 'i' } },
      { utrReferenceNumber: { $regex: s, $options: 'i' } },
      { accountantName: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    BankDeposit,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createBankDeposit(request, reply) {
  const data = enforceBranchCreation(request, request.body)

  // Duplicate UTR check
  if (data.utrReferenceNumber && data.utrReferenceNumber.trim()) {
    const existing = await BankDeposit.findOne({ utrReferenceNumber: data.utrReferenceNumber.trim() })
    if (existing) {
      return reply.status(409).send({
        error: 'Conflict',
        message: `Duplicate UTR reference detected (${data.utrReferenceNumber}). This deposit slip was already recorded.`,
      })
    }
  }

  const depositId = data.depositId || (await generateDepositId())

  const deposit = new BankDeposit({
    ...data,
    depositId,
    depositDate: data.depositDate || getTodayDateStr(),
    accountantId: data.accountantId || request.user?.employeeId || 'ETY-EMP-003',
    accountantName: data.accountantName || request.user?.name || 'Sneha Verma',
    branchId: data.branchId || 'br-patna',
    branchName: data.branchName || 'Patna Main Branch',
    status: data.status || 'DEPOSITED',
  })
  await deposit.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Bank Deposit',
    action: 'Create Deposit Slip',
    recordId: depositId,
    remarks: `Deposited ₹${data.depositAmount} to ${data.bankName} (UTR: ${data.utrReferenceNumber}) for ${data.branchName}`,
  })

  return reply.status(201).send(deposit)
}

export async function getReconciliations(request, reply) {
  const { date, search } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (date) query.date = date

  if (search) {
    const s = search.trim()
    query.$or = [
      { branchName: { $regex: s, $options: 'i' } },
      { status: { $regex: s, $options: 'i' } },
      { reconciliationId: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Reconciliation,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function generateReconciliation(request, reply) {
  const user = request.user
  const branchId = user?.role === 'SUPER_ADMIN' ? (request.body?.branchId || 'br-patna') : (user?.branchId || 'br-patna')
  const branchName = user?.role === 'SUPER_ADMIN' ? (request.body?.branchName || 'Patna Main Branch') : (user?.branchName || 'Patna Main Branch')
  const date = request.body?.date || getTodayDateStr()

  const collections = await Collection.aggregate([
    { $match: { branchId, collectionDate: date } },
  ])
  const deposits = await BankDeposit.aggregate([
    { $match: { branchId, depositDate: date } },
  ])

  const foCash = collections.filter((c) => c.paymentMode === 'CASH').reduce((sum, c) => sum + (c.amountReceived || 0), 0)
  const online = collections.filter((c) => c.paymentMode !== 'CASH').reduce((sum, c) => sum + (c.amountReceived || 0), 0)
  const deposited = deposits.reduce((sum, d) => sum + (d.depositAmount || 0), 0)

  const expected = foCash
  const actual = deposited
  const diff = Math.abs(expected - actual)
  const status = diff === 0 ? 'MATCHED' : 'MISMATCH'

  const rec = new Reconciliation({
    date,
    branchId,
    branchName,
    fieldOfficerCollection: foCash,
    branchReceived: foCash,
    bankDeposit: deposited,
    onlinePayment: online,
    expectedAmount: expected,
    actualAmount: actual,
    difference: diff,
    status,
    remarks: diff === 0 ? 'All 4 ways matched cleanly.' : `Mismatch detected of ₹${diff}. Investigation required.`,
  })
  await rec.save()

  return reply.status(201).send(rec)
}

export async function resolveReconciliation(request, reply) {
  const { id } = request.params
  const { notes } = request.body

  const rec = await Reconciliation.findById(id)
  if (!rec) return reply.status(404).send({ error: 'NotFound', message: 'Reconciliation record not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, rec, 'Reconciliation')) return

  rec.status = 'MATCHED'
  rec.remarks = `Resolved: ${notes}`
  await rec.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Reconciliation',
    action: 'Resolve Mismatch',
    recordId: id,
    remarks: `Reconciliation manually resolved for ${rec.branchName}. Notes: ${notes}`,
  })

  return reply.send(rec)
}
