import { LoanApplication, LoanMaster } from '@/types'

function todayStamp() {
  const today = new Date()
  return `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`
}

export function previewLoanFromApplication(app: LoanApplication): LoanMaster & { schedulePreview: true; purpose?: string } {
  const principal = Number(app.requestedAmount) || 0
  const annualRate = Number(app.interestRate) || 20
  const months = Number(app.tenureMonths) || 12
  const frequency = app.frequency || 'WEEKLY'

  let totalInstallments = 52
  let installmentIntervalDays = 7
  if (frequency === 'WEEKLY') {
    totalInstallments = Math.round((months * 52) / 12)
    installmentIntervalDays = 7
  } else if (frequency === 'HALF_MONTHLY') {
    totalInstallments = months * 2
    installmentIntervalDays = 15
  } else if (frequency === 'MONTHLY') {
    totalInstallments = months
    installmentIntervalDays = 30
  }
  if (totalInstallments <= 0) totalInstallments = 52

  const totalInterest = Math.round(principal * (annualRate / 100) * (months / 12))
  const totalPayable = principal + totalInterest
  const emiAmount = Math.round(totalPayable / totalInstallments)
  const today = new Date()
  const schedule = Array.from({ length: totalInstallments }, (_, index) => {
    const due = new Date(today)
    due.setDate(today.getDate() + (index + 1) * installmentIntervalDays)
    const dueDate = `${String(due.getDate()).padStart(2, '0')}/${String(due.getMonth() + 1).padStart(2, '0')}/${due.getFullYear()}`
    return {
      installmentNumber: index + 1,
      dueDate,
      principal: Math.round(principal / totalInstallments),
      interest: Math.round(totalInterest / totalInstallments),
      totalDue: emiAmount,
      paidAmount: 0,
      pendingAmount: emiAmount,
      status: index === 0 ? 'DUE' as const : 'UPCOMING' as const,
    }
  })

  return {
    id: app.applicationNumber,
    loanCode: app.applicationNumber,
    applicationNumber: app.applicationNumber,
    customerId: app.customerId,
    customerName: app.customerName,
    branchId: app.branchId,
    branchName: app.branchName,
    centreId: app.centreId,
    centreName: app.centreName,
    groupId: app.groupId,
    groupName: app.groupName,
    fieldOfficerId: app.fieldOfficerId,
    fieldOfficerName: app.fieldOfficerName,
    loanProduct: app.loanProduct,
    loanAmount: principal,
    interestRate: annualRate,
    interestType: app.interestType,
    interestAmount: totalInterest,
    totalPayable,
    loanDate: app.applicationDate,
    disbursementDate: '',
    emiAmount,
    frequency,
    tenure: totalInstallments,
    totalInstallments,
    paidInstallments: 0,
    pendingInstallments: totalInstallments,
    paidAmount: 0,
    outstanding: totalPayable,
    nextDueDate: schedule[0]?.dueDate || todayStamp(),
    status: (app.status || 'APPLIED') as LoanMaster['status'],
    schedule,
    schedulePreview: true,
    purpose: app.purpose,
  }
}
