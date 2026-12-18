import { Customer, LoanMaster, Collection, Disbursement } from '../models/index.js'
import { getTodayDateStr } from '../utils/dateHelper.js'

function cleanId(v) {
  if (v === undefined || v === null) return ''
  const s = String(v).trim()
  if (!s || s === 'all' || s === 'ALL') return ''
  return s
}

function applyDateRange(match, field, fromDate, toDate) {
  const from = cleanId(fromDate)
  const to = cleanId(toDate)
  if (!from && !to) return
  match[field] = {}
  if (from) match[field].$gte = from
  if (to) match[field].$lte = to
}

async function resolveCustomerIds(locationMatch) {
  if (!Object.keys(locationMatch).length) return null
  const rows = await Customer.find(locationMatch).select('customerId').lean()
  return rows.map((r) => r.customerId).filter(Boolean)
}

/**
 * Filtered portfolio / collection analytics for the Reports page.
 * Default scope = all branches (for SUPER_ADMIN); branch staff locked via branchFilter.
 */
export async function getReportsAnalytics(filters = {}, branchFilter = {}) {
  const branchId = cleanId(filters.branchId) || cleanId(branchFilter.branchId)
  const centreId = cleanId(filters.centreId)
  const groupId = cleanId(filters.groupId)
  const loanProduct = cleanId(filters.loanProduct) || cleanId(filters.productName)
  const productId = cleanId(filters.productId)
  const stateId = cleanId(filters.stateId)
  const districtId = cleanId(filters.districtId)
  const blockId = cleanId(filters.blockId)
  const fromDate = cleanId(filters.fromDate)
  const toDate = cleanId(filters.toDate)

  const locationMatch = {}
  if (stateId) locationMatch.stateId = stateId
  if (districtId) locationMatch.districtId = districtId
  if (blockId) locationMatch.blockId = blockId

  const customerIds = await resolveCustomerIds(locationMatch)

  const loanMatch = { ...branchFilter }
  if (branchId) loanMatch.branchId = branchId
  if (centreId) loanMatch.centreId = centreId
  if (groupId) loanMatch.groupId = groupId
  if (loanProduct) loanMatch.loanProduct = loanProduct
  if (productId) loanMatch.productId = productId
  if (customerIds) {
    if (customerIds.length === 0) {
      return emptyAnalytics()
    }
    loanMatch.customerId = { $in: customerIds }
  }
  applyDateRange(loanMatch, 'disbursementDate', fromDate, toDate)

  const colMatch = { ...branchFilter }
  if (branchId) colMatch.branchId = branchId
  if (centreId) colMatch.centreId = centreId
  if (groupId) colMatch.groupId = groupId
  if (stateId) colMatch.stateId = stateId
  if (districtId) colMatch.districtId = districtId
  if (blockId) colMatch.blockId = blockId
  if (customerIds) colMatch.customerId = { $in: customerIds }
  applyDateRange(colMatch, 'collectionDate', fromDate, toDate)

  // When filtering by product, limit collections to loans of that product
  if (loanProduct || productId) {
    const loanCodes = await LoanMaster.find(loanMatch).select('loanCode').lean()
    const codes = loanCodes.map((l) => l.loanCode).filter(Boolean)
    if (!codes.length) {
      // still return loan-side zeros + empty collections
      colMatch.loanCode = { $in: ['__none__'] }
    } else {
      colMatch.loanCode = { $in: codes }
      // drop location-only keys that may not be stamped on older collections
      delete colMatch.stateId
      delete colMatch.districtId
      delete colMatch.blockId
      delete colMatch.customerId
    }
  }

  // Disbursement docs only carry branch + customer + date (no centre/product fields)
  const hasLoanScopedFilter = Boolean(centreId || groupId || loanProduct || productId || customerIds)
  const disbMatch = { status: 'DISBURSED', ...branchFilter }
  if (branchId) disbMatch.branchId = branchId
  if (customerIds) disbMatch.customerId = { $in: customerIds }
  applyDateRange(disbMatch, 'date', fromDate, toDate)

  const todayStr = getTodayDateStr()

  const [loanAgg, colAgg, disbAgg, byBranch, byProduct, byModeTrend] = await Promise.all([
    LoanMaster.aggregate([
      { $match: loanMatch },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                loanCount: { $sum: 1 },
                activeCount: {
                  $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] },
                },
                overdueCount: {
                  $sum: { $cond: [{ $eq: ['$status', 'OVERDUE'] }, 1, 0] },
                },
                closedCount: {
                  $sum: { $cond: [{ $eq: ['$status', 'CLOSED'] }, 1, 0] },
                },
                totalLoanAmount: { $sum: { $ifNull: ['$loanAmount', 0] } },
                totalPaid: { $sum: { $ifNull: ['$paidAmount', 0] } },
                outstanding: {
                  $sum: {
                    $cond: [
                      { $in: ['$status', ['ACTIVE', 'OVERDUE']] },
                      { $ifNull: ['$outstanding', 0] },
                      0,
                    ],
                  },
                },
                overdueAmount: {
                  $sum: {
                    $cond: [
                      { $eq: ['$status', 'OVERDUE'] },
                      { $ifNull: ['$outstanding', 0] },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          dueFromSchedule: [
            { $unwind: { path: '$schedule', preserveNullAndEmptyArrays: false } },
            {
              $match: {
                'schedule.status': { $in: ['DUE', 'OVERDUE', 'PARTIAL'] },
              },
            },
            {
              $group: {
                _id: null,
                dueAmount: { $sum: { $ifNull: ['$schedule.pendingAmount', 0] } },
                dueInstallments: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    Collection.aggregate([
      { $match: colMatch },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                collectionCount: { $sum: 1 },
                totalCollected: { $sum: { $ifNull: ['$amountReceived', 0] } },
                cash: {
                  $sum: {
                    $cond: [
                      { $eq: ['$paymentMode', 'CASH'] },
                      { $ifNull: ['$amountReceived', 0] },
                      0,
                    ],
                  },
                },
                upi: {
                  $sum: {
                    $cond: [
                      { $eq: ['$paymentMode', 'UPI'] },
                      { $ifNull: ['$amountReceived', 0] },
                      0,
                    ],
                  },
                },
                bank: {
                  $sum: {
                    $cond: [
                      { $eq: ['$paymentMode', 'BANK'] },
                      { $ifNull: ['$amountReceived', 0] },
                      0,
                    ],
                  },
                },
                cheque: {
                  $sum: {
                    $cond: [
                      { $eq: ['$paymentMode', 'CHEQUE'] },
                      { $ifNull: ['$amountReceived', 0] },
                      0,
                    ],
                  },
                },
                todayCollected: {
                  $sum: {
                    $cond: [
                      { $eq: ['$collectionDate', todayStr] },
                      { $ifNull: ['$amountReceived', 0] },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          byMode: [
            {
              $group: {
                _id: '$paymentMode',
                amount: { $sum: { $ifNull: ['$amountReceived', 0] } },
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    hasLoanScopedFilter
      ? Promise.resolve([])
      : Disbursement.aggregate([
          { $match: disbMatch },
          {
            $group: {
              _id: null,
              disbursementCount: { $sum: 1 },
              totalDisbursed: { $sum: { $ifNull: ['$loanAmount', 0] } },
            },
          },
        ]),
    LoanMaster.aggregate([
      { $match: loanMatch },
      {
        $group: {
          _id: { branchId: '$branchId', branchName: '$branchName' },
          loans: { $sum: 1 },
          disbursed: { $sum: { $ifNull: ['$loanAmount', 0] } },
          outstanding: {
            $sum: {
              $cond: [
                { $in: ['$status', ['ACTIVE', 'OVERDUE']] },
                { $ifNull: ['$outstanding', 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { disbursed: -1 } },
      { $limit: 12 },
    ]),
    LoanMaster.aggregate([
      { $match: loanMatch },
      {
        $group: {
          _id: '$loanProduct',
          loans: { $sum: 1 },
          amount: { $sum: { $ifNull: ['$loanAmount', 0] } },
          outstanding: {
            $sum: {
              $cond: [
                { $in: ['$status', ['ACTIVE', 'OVERDUE']] },
                { $ifNull: ['$outstanding', 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { amount: -1 } },
      { $limit: 10 },
    ]),
    Collection.aggregate([
      { $match: colMatch },
      {
        $group: {
          _id: '$collectionDate',
          amount: { $sum: { $ifNull: ['$amountReceived', 0] } },
          cash: {
            $sum: {
              $cond: [{ $eq: ['$paymentMode', 'CASH'] }, { $ifNull: ['$amountReceived', 0] }, 0],
            },
          },
          upi: {
            $sum: {
              $cond: [{ $eq: ['$paymentMode', 'UPI'] }, { $ifNull: ['$amountReceived', 0] }, 0],
            },
          },
          bank: {
            $sum: {
              $cond: [{ $eq: ['$paymentMode', 'BANK'] }, { $ifNull: ['$amountReceived', 0] }, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 31 },
    ]),
  ])

  const loanTotals = loanAgg?.[0]?.totals?.[0] || {}
  const dueTotals = loanAgg?.[0]?.dueFromSchedule?.[0] || {}
  const colTotals = colAgg?.[0]?.totals?.[0] || {}
  const disbTotals = disbAgg?.[0] || {}
  const modeRows = colAgg?.[0]?.byMode || []

  const paymentModes = {
    CASH: colTotals.cash || 0,
    UPI: colTotals.upi || 0,
    BANK: colTotals.bank || 0,
    CHEQUE: colTotals.cheque || 0,
  }

  return {
    summary: {
      loanCount: loanTotals.loanCount || 0,
      activeLoans: loanTotals.activeCount || 0,
      overdueLoans: loanTotals.overdueCount || 0,
      closedLoans: loanTotals.closedCount || 0,
      totalLoanAmount: loanTotals.totalLoanAmount || 0,
      totalDisbursed: disbTotals.totalDisbursed || loanTotals.totalLoanAmount || 0,
      disbursementCount: disbTotals.disbursementCount || 0,
      totalCollected: colTotals.totalCollected || 0,
      totalPaidOnLoans: loanTotals.totalPaid || 0,
      outstanding: loanTotals.outstanding || 0,
      overdueAmount: loanTotals.overdueAmount || 0,
      dueAmount: dueTotals.dueAmount || 0,
      dueInstallments: dueTotals.dueInstallments || 0,
      collectionCount: colTotals.collectionCount || 0,
      todayCollected: colTotals.todayCollected || 0,
      paymentModes,
    },
    charts: {
      byBranch: (byBranch || []).map((r) => ({
        name: r._id?.branchName || r._id?.branchId || 'Unknown',
        loans: r.loans || 0,
        disbursed: r.disbursed || 0,
        outstanding: r.outstanding || 0,
      })),
      byProduct: (byProduct || []).map((r) => ({
        name: r._id || 'Unknown',
        loans: r.loans || 0,
        amount: r.amount || 0,
        outstanding: r.outstanding || 0,
      })),
      collectionTrend: (byModeTrend || []).map((r) => ({
        date: r._id,
        amount: r.amount || 0,
        cash: r.cash || 0,
        upi: r.upi || 0,
        bank: r.bank || 0,
      })),
      paymentModeBreakdown: modeRows.map((r) => ({
        mode: r._id || 'OTHER',
        amount: r.amount || 0,
        count: r.count || 0,
      })),
    },
  }
}

function emptyAnalytics() {
  return {
    summary: {
      loanCount: 0,
      activeLoans: 0,
      overdueLoans: 0,
      closedLoans: 0,
      totalLoanAmount: 0,
      totalDisbursed: 0,
      disbursementCount: 0,
      totalCollected: 0,
      totalPaidOnLoans: 0,
      outstanding: 0,
      overdueAmount: 0,
      dueAmount: 0,
      dueInstallments: 0,
      collectionCount: 0,
      todayCollected: 0,
      paymentModes: { CASH: 0, UPI: 0, BANK: 0, CHEQUE: 0 },
    },
    charts: {
      byBranch: [],
      byProduct: [],
      collectionTrend: [],
      paymentModeBreakdown: [],
    },
  }
}
