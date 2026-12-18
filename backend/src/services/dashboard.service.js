import {
  Branch,
  Customer,
  LoanMaster,
  LoanApplication,
  Disbursement,
  Collection,
  CashTracking,
  BankDeposit,
  Centre,
  Group,
  User,
} from '../models/index.js'
import { getTodayDateStr } from '../utils/dateHelper.js'

export async function getRoleDashboardSummary(user, filters = {}) {
  const role = user?.role || 'SUPER_ADMIN'
  const userBranchId = user?.branchId
  const requestedBranchId = filters.branchId

  // Scope determination
  let effectiveBranchId = null
  if (role === 'SUPER_ADMIN') {
    if (requestedBranchId && requestedBranchId !== 'ALL' && requestedBranchId !== 'all') {
      effectiveBranchId = requestedBranchId
    }
  } else {
    // Non-super-admins are strictly bound to their assigned branch
    effectiveBranchId = userBranchId
  }

  // Base scope filters
  const branchFilter = effectiveBranchId ? { branchId: effectiveBranchId } : {}
  const foFilter = role === 'FIELD_OFFICER' && user?.employeeId
    ? { fieldOfficerId: user.employeeId }
    : branchFilter

  const todayStr = getTodayDateStr()

  // 1. MongoDB Aggregation Pipeline for LoanMaster
  const [loanStatsResult] = await LoanMaster.aggregate([
    { $match: foFilter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              activeCount: {
                $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] },
              },
              overdueCount: {
                $sum: { $cond: [{ $eq: ['$status', 'OVERDUE'] }, 1, 0] },
              },
              closedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'CLOSED'] }, 1, 0] },
              },
              totalDisbursed: { $sum: '$loanAmount' },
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
        ],
        overdueList: [
          { $match: { status: 'OVERDUE' } },
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 1,
              loanCode: 1,
              customerName: 1,
              customerId: 1,
              outstanding: 1,
              nextDueDate: 1,
              branchName: 1,
            },
          },
        ],
      },
    },
  ])

  // 2. MongoDB Aggregation Pipeline for LoanApplication
  const [appStatsResult] = await LoanApplication.aggregate([
    { $match: foFilter },
    {
      $facet: {
        statusBreakdown: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
        ],
        recentApplications: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 1,
              applicationNumber: 1,
              customerName: 1,
              requestedAmount: 1,
              status: 1,
              loanProduct: 1,
              applicationDate: 1,
              branchName: 1,
            },
          },
        ],
        pendingApplications: [
          { $match: { status: { $in: ['APPLIED', 'FO_VERIFIED'] } } },
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 1,
              applicationNumber: 1,
              customerName: 1,
              requestedAmount: 1,
              status: 1,
              loanProduct: 1,
              applicationDate: 1,
              branchName: 1,
            },
          },
        ],
      },
    },
  ])

  // 3. MongoDB Aggregation Pipeline for Collection
  const [collectionStatsResult] = await Collection.aggregate([
    { $match: foFilter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalAmount: { $sum: { $ifNull: ['$amountReceived', 0] } },
              todayAmount: {
                $sum: {
                  $cond: [
                    { $eq: ['$collectionDate', todayStr] },
                    { $ifNull: ['$amountReceived', 0] },
                    0,
                  ],
                },
              },
              todayCash: {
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
              todayOnline: {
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
        ],
        recentCollections: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 1,
              collectionId: 1,
              receiptNumber: 1,
              customerName: 1,
              amountReceived: 1,
              paymentMode: 1,
              collectionDate: 1,
              branchName: 1,
            },
          },
        ],
      },
    },
  ])

  // 4. MongoDB Aggregation Pipeline for Customer
  const [customerStatsResult] = await Customer.aggregate([
    { $match: foFilter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalCustomers: { $sum: 1 },
              verifiedBorrowers: {
                $sum: { $cond: [{ $eq: ['$kycStatus', 'VERIFIED'] }, 1, 0] },
              },
              pendingKYC: {
                $sum: { $cond: [{ $eq: ['$kycStatus', 'PENDING'] }, 1, 0] },
              },
            },
          },
        ],
      },
    },
  ])

  // 5. Additional role-specific collections
  const [
    totalBranches,
    recentDisbursements,
    totalCentres,
    totalGroups,
    teamMembers,
    todayBankDepositsAgg,
    pendingCashDepositAgg,
  ] = await Promise.all([
    Branch.countDocuments({ status: 'ACTIVE' }),
    Disbursement.aggregate([
      { $match: foFilter },
      { $sort: { createdAt: -1 } },
      { $limit: 5 },
    ]),
    Centre.countDocuments(branchFilter),
    Group.countDocuments(branchFilter),
    User.aggregate([
      { $match: branchFilter },
      { $project: { password: 0 } },
      { $sort: { createdAt: -1 } },
      { $limit: 5 },
    ]),
    BankDeposit.aggregate([
      { $match: branchFilter },
      {
        $group: {
          _id: null,
          todayTotal: {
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
    CashTracking.aggregate([
      { $match: { ...branchFilter, status: 'PENDING_VERIFICATION' } },
      {
        $group: {
          _id: null,
          pendingTotal: { $sum: { $ifNull: ['$cashSubmitted', 0] } },
        },
      },
    ]),
  ])

  // Extract aggregation numbers safely
  const loanTotals = loanStatsResult?.totals?.[0] || {}
  const appStatusMap = (appStatsResult?.statusBreakdown || []).reduce((acc, curr) => {
    acc[curr._id] = curr.count
    return acc
  }, {})
  const colTotals = collectionStatsResult?.totals?.[0] || {}
  const custTotals = customerStatsResult?.totals?.[0] || {}

  const activeLoansCount = loanTotals.activeCount || 0
  const overdueLoansCount = loanTotals.overdueCount || 0
  const totalDisbursed = loanTotals.totalDisbursed || 0
  const outstandingAmount = loanTotals.outstandingAmount || 0
  const overdueAmount = loanTotals.overdueAmount || 0

  const appliedCount = appStatusMap['APPLIED'] || 0
  const foVerifiedCount = appStatusMap['FO_VERIFIED'] || 0
  const bmApprovedCount = appStatusMap['BM_APPROVED'] || 0
  const readyForDisbursementCount = (appStatusMap['READY_FOR_DISBURSEMENT'] || 0) + bmApprovedCount
  const pendingApplicationsCount = appliedCount + foVerifiedCount

  const todayCollection = colTotals.todayAmount || 0
  const monthlyCollection = colTotals.totalAmount || 0
  const todayCashCollection = colTotals.todayCash || 0
  const todayOnlineCollection = colTotals.todayOnline || 0

  const totalCustomers = custTotals.totalCustomers || 0
  const verifiedBorrowers = custTotals.verifiedBorrowers || 0
  const pendingKYC = custTotals.pendingKYC || 0

  const todayBankDeposits = todayBankDepositsAgg?.[0]?.todayTotal || 0
  const pendingCashDeposit = pendingCashDepositAgg?.[0]?.pendingTotal || 0

  // Pipeline stages for charting
  const pipelineData = [
    { stage: 'Applied', count: appliedCount },
    { stage: 'Verified', count: foVerifiedCount },
    { stage: 'Approved', count: bmApprovedCount },
    { stage: 'Disbursed', count: activeLoansCount },
    { stage: 'Overdue', count: overdueLoansCount },
  ]

  return {
    role,
    branchId: effectiveBranchId || 'ALL',
    user: {
      id: user?.id,
      name: user?.name,
      employeeId: user?.employeeId,
      role,
      branchId: user?.branchId,
      branchName: user?.branchName,
    },
    summary: {
      totalBranches,
      totalCustomers,
      verifiedBorrowers,
      pendingKYC,
      activeLoansCount,
      totalDisbursed,
      todayCollection,
      monthlyCollection,
      outstandingAmount,
      overdueCount: overdueLoansCount,
      overdueAmount,
      pendingApplicationsCount,
      readyForDisbursementCount,
      todayCashCollection,
      todayOnlineCollection,
      pendingCashDeposit,
      todayBankDeposits,
      totalCentres,
      totalGroups,
    },
    pipelineData,
    recentApplications: appStatsResult?.recentApplications || [],
    pendingApplications: appStatsResult?.pendingApplications || [],
    recentCollections: collectionStatsResult?.recentCollections || [],
    recentDisbursements: recentDisbursements || [],
    overdueLoans: loanStatsResult?.overdueList || [],
    teamMembers: teamMembers || [],
  }
}
