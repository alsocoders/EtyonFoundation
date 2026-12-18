import { getTodayDateStr } from '../utils/dateHelper.js'

export function calculateLoanSchedule({
  loanAmount,
  interestRate = 20,
  tenureMonths = 12,
  frequency = 'WEEKLY',
}) {
  const principal = Number(loanAmount)
  const annualRate = Number(interestRate)
  const months = Number(tenureMonths)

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

  // Flat interest formula: Total Interest = Principal * (annualRate / 100) * (months / 12)
  const totalInterest = Math.round(principal * (annualRate / 100) * (months / 12))
  const totalPayable = principal + totalInterest
  const emiAmount = Math.round(totalPayable / totalInstallments)

  const schedule = []
  const today = new Date()

  for (let i = 1; i <= totalInstallments; i++) {
    const dueD = new Date(today)
    dueD.setDate(today.getDate() + i * installmentIntervalDays)
    const dStr = `${String(dueD.getDate()).padStart(2, '0')}/${String(dueD.getMonth() + 1).padStart(2, '0')}/${dueD.getFullYear()}`

    const itemPrincipal = Math.round(principal / totalInstallments)
    const itemInterest = Math.round(totalInterest / totalInstallments)

    schedule.push({
      installmentNumber: i,
      dueDate: dStr,
      principal: itemPrincipal,
      interest: itemInterest,
      totalDue: emiAmount,
      paidAmount: 0,
      pendingAmount: emiAmount,
      status: i === 1 ? 'DUE' : 'UPCOMING',
    })
  }

  return {
    totalInstallments,
    totalInterest,
    totalPayable,
    emiAmount,
    schedule,
    disbursementDate: getTodayDateStr(),
    nextDueDate: schedule[0]?.dueDate || getTodayDateStr(),
  }
}
