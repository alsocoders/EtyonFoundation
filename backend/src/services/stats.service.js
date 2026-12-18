import {
  Branch,
  Customer,
  LoanMaster,
  LoanApplication,
  Disbursement,
  Collection,
  BankDeposit,
  Reconciliation,
} from '../models/index.js'
import { getTodayDateStr } from '../utils/dateHelper.js'

export async function getSuperAdminStatistics() {
  const todayStr = getTodayDateStr()

  const [
    totalBranches,
    totalCustomers,
    loanAggResult,
    disbAggResult,
    collectionAggResult,
  ] = await Promise.all([
    Branch.countDocuments({ status: 'ACTIVE' }),
    Customer.countDocuments(),
    LoanMaster.aggregate([
      {
        $group: {
          _id: null,
          activeLoansCount: {
            $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] },
          },
          outstandingAmount: {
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
    ]),
    Disbursement.aggregate([
      { $match: { status: 'DISBURSED' } },
      {
        $group: {
          _id: null,
          totalDisbursed: { $sum: { $ifNull: ['$loanAmount', 0] } },
        },
      },
    ]),
    Collection.aggregate([
      {
        $group: {
          _id: null,
          monthlyCollection: { $sum: { $ifNull: ['$amountReceived', 0] } },
          todayCollection: {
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
    ]),
  ])

  const loanAgg = loanAggResult[0] || {}
  const disbAgg = disbAggResult[0] || {}
  const colAgg = collectionAggResult[0] || {}

  return {
    totalBranches,
    totalCustomers,
    activeLoansCount: loanAgg.activeLoansCount || 0,
    totalDisbursed: disbAgg.totalDisbursed || 0,
    todayCollection: colAgg.todayCollection || 0,
    monthlyCollection: colAgg.monthlyCollection || 0,
    outstandingAmount: loanAgg.outstandingAmount || 0,
    overdueAmount: loanAgg.overdueAmount || 0,
  }
}

export async function getBranchStatistics(branchId) {
  const query = branchId && branchId !== 'all' ? { branchId } : {}
  const todayStr = getTodayDateStr()

  const [
    totalCustomers,
    pendingKYC,
    appAggResult,
    loanAggResult,
    collectionAggResult,
  ] = await Promise.all([
    Customer.countDocuments(query),
    Customer.countDocuments({ ...query, kycStatus: 'PENDING' }),
    LoanApplication.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          pendingApplications: {
            $sum: { $cond: [{ $eq: ['$status', 'APPLIED'] }, 1, 0] },
          },
          pendingApproval: {
            $sum: {
              $cond: [
                { $in: ['$status', ['APPLIED', 'FO_VERIFIED']] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    LoanMaster.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          activeLoansCount: {
            $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] },
          },
          overdueCount: {
            $sum: { $cond: [{ $eq: ['$status', 'OVERDUE'] }, 1, 0] },
          },
          outstanding: {
            $sum: {
              $cond: [
                { $in: ['$status', ['ACTIVE', 'OVERDUE']] },
                { $ifNull: ['$outstanding', 0] },
                0,
              ],
            },
          },
          overdue: {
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
    ]),
    Collection.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          monthlyCollection: { $sum: { $ifNull: ['$amountReceived', 0] } },
          todayCollection: {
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
    ]),
  ])

  const appAgg = appAggResult[0] || {}
  const loanAgg = loanAggResult[0] || {}
  const colAgg = collectionAggResult[0] || {}

  return {
    totalCustomers,
    activeLoansCount: loanAgg.activeLoansCount || 0,
    pendingKYC,
    pendingApplications: appAgg.pendingApplications || 0,
    pendingApproval: appAgg.pendingApproval || 0,
    todayCollection: colAgg.todayCollection || 0,
    monthlyCollection: colAgg.monthlyCollection || 0,
    outstanding: loanAgg.outstanding || 0,
    overdue: loanAgg.overdue || 0,
  }
}

export async function getAccountantStatistics(branchId) {
  const query = branchId && branchId !== 'all' ? { branchId } : {}
  const todayStr = getTodayDateStr()

  const [
    collectionAggResult,
    depositAggResult,
    reconciliationPending,
    disbursementPending,
  ] = await Promise.all([
    Collection.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          todayCollection: {
            $sum: {
              $cond: [
                { $eq: ['$collectionDate', todayStr] },
                { $ifNull: ['$amountReceived', 0] },
                0,
              ],
            },
          },
          cashCollection: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$collectionDate', todayStr] },
                    { $eq: ['$paymentMode', 'CASH'] },
                  ],
                },
                { $ifNull: ['$amountReceived', 0] },
                0,
              ],
            },
          },
          onlineCollection: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$collectionDate', todayStr] },
                    { $ne: ['$paymentMode', 'CASH'] },
                  ],
                },
                { $ifNull: ['$amountReceived', 0] },
                0,
              ],
            },
          },
        },
      },
    ]),
    BankDeposit.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          bankDepositToday: {
            $sum: {
              $cond: [
                { $eq: ['$depositDate', todayStr] },
                { $ifNull: ['$depositAmount', 0] },
                0,
              ],
            },
          },
        },
      },
    ]),
    Reconciliation.countDocuments({
      ...query,
      status: { $in: ['MISMATCH', 'PENDING'] },
    }),
    LoanApplication.countDocuments({
      ...query,
      status: { $in: ['BM_APPROVED', 'READY_FOR_DISBURSEMENT'] },
    }),
  ])

  const colAgg = collectionAggResult[0] || {}
  const depAgg = depositAggResult[0] || {}

  const todayCollection = colAgg.todayCollection || 0
  const cashCollection = colAgg.cashCollection || 0
  const onlineCollection = colAgg.onlineCollection || 0
  const bankDepositToday = depAgg.bankDepositToday || 0

  const pendingCashDeposit = Math.max(0, cashCollection - bankDepositToday)
  const openingCash = 12500
  const closingCash = openingCash + cashCollection - bankDepositToday

  return {
    todayCollection,
    cashCollection,
    onlineCollection,
    pendingCashDeposit,
    bankDepositToday,
    reconciliationPending,
    disbursementPending,
    openingCash,
    closingCash,
  }
}

export async function getFieldOfficerStatistics(foId) {
  const query = foId ? { fieldOfficerId: foId } : {}
  const todayStr = getTodayDateStr()

  const [
    assignedCustomers,
    loanAggResult,
    collectionAggResult,
  ] = await Promise.all([
    Customer.countDocuments(query),
    LoanMaster.aggregate([
      { $match: { ...query, status: 'ACTIVE' } },
      {
        $group: {
          _id: null,
          activeLoansCount: { $sum: 1 },
          todayDueAmount: { $sum: { $ifNull: ['$emiAmount', 0] } },
          overdueCount: {
            $sum: { $cond: [{ $eq: ['$status', 'OVERDUE'] }, 1, 0] },
          },
        },
      },
    ]),
    Collection.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          todayCollectionAmount: {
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
    ]),
  ])

  const loanAgg = loanAggResult[0] || {}
  const colAgg = collectionAggResult[0] || {}

  const todayDueAmount = loanAgg.todayDueAmount || 0
  const todayCollectionAmount = colAgg.todayCollectionAmount || 0
  const pendingCollectionAmount = Math.max(0, todayDueAmount - todayCollectionAmount)

  return {
    assignedCustomers,
    todayDueAmount,
    todayCollectionAmount,
    pendingCollectionAmount,
    overdueCount: loanAgg.overdueCount || 0,
    activeLoansCount: loanAgg.activeLoansCount || 0,
  }
}
