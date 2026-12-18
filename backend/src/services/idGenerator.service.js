import {
  Customer,
  Centre,
  Group,
  LoanApplication,
  LoanMaster,
  Disbursement,
  Collection,
  Receipt,
  BankDeposit,
  State,
  District,
  Block,
} from '../models/index.js'

export async function generateCustomerId() {
  let nextCustNum = (await Customer.countDocuments()) + 1
  let customerId = `ETY-CUST-2026-${String(nextCustNum).padStart(6, '0')}`
  while (await Customer.findOne({ customerId })) {
    nextCustNum++
    customerId = `ETY-CUST-2026-${String(nextCustNum).padStart(6, '0')}`
  }
  return customerId
}

export async function generateReferenceTicketNumber() {
  let nextTicketNum = (await Customer.countDocuments()) + 1
  let referenceTicketNumber = `TCK-2026-${String(nextTicketNum).padStart(6, '0')}`
  while (await Customer.findOne({ referenceTicketNumber })) {
    nextTicketNum++
    referenceTicketNumber = `TCK-2026-${String(nextTicketNum).padStart(6, '0')}`
  }
  return referenceTicketNumber
}

export async function generateCentreId() {
  let nextNum = (await Centre.countDocuments()) + 1
  let centreId = `ETY-CEN-${String(nextNum).padStart(6, '0')}`
  while (await Centre.findOne({ centreId })) {
    nextNum++
    centreId = `ETY-CEN-${String(nextNum).padStart(6, '0')}`
  }
  return centreId
}

export async function generateGroupId() {
  let nextNum = (await Group.countDocuments()) + 1
  let groupId = `ETY-GRP-${String(nextNum).padStart(6, '0')}`
  while (await Group.findOne({ groupId })) {
    nextNum++
    groupId = `ETY-GRP-${String(nextNum).padStart(6, '0')}`
  }
  return groupId
}

export async function generateApplicationNumber() {
  let nextAppNum = (await LoanApplication.countDocuments()) + 1
  let applicationNumber = `ETY-APP-2026-${String(nextAppNum).padStart(6, '0')}`
  while (await LoanApplication.findOne({ applicationNumber })) {
    nextAppNum++
    applicationNumber = `ETY-APP-2026-${String(nextAppNum).padStart(6, '0')}`
  }
  return applicationNumber
}

export async function generateLoanCode() {
  let nextMasterNum = (await LoanMaster.countDocuments()) + 1
  let loanCode = `ETY-LN-2026-${String(nextMasterNum).padStart(6, '0')}`
  while (await LoanMaster.findOne({ loanCode })) {
    nextMasterNum++
    loanCode = `ETY-LN-2026-${String(nextMasterNum).padStart(6, '0')}`
  }
  return loanCode
}

export async function generateDisbursementId() {
  let nextDisbNum = (await Disbursement.countDocuments()) + 1
  let disbursementId = `ETY-DISB-2026-${String(nextDisbNum).padStart(6, '0')}`
  while (await Disbursement.findOne({ disbursementId })) {
    nextDisbNum++
    disbursementId = `ETY-DISB-2026-${String(nextDisbNum).padStart(6, '0')}`
  }
  return disbursementId
}

export async function generateCollectionId() {
  let nextColNum = (await Collection.countDocuments()) + 1
  let collectionId = `ETY-COL-2026-${String(nextColNum).padStart(6, '0')}`
  while (await Collection.findOne({ collectionId })) {
    nextColNum++
    collectionId = `ETY-COL-2026-${String(nextColNum).padStart(6, '0')}`
  }
  return collectionId
}

export async function generateReceiptNumber() {
  let nextRecNum = (await Receipt.countDocuments()) + 1
  let receiptNumber = `RCP-2026-${String(nextRecNum).padStart(6, '0')}`
  while (await Receipt.findOne({ receiptNumber })) {
    nextRecNum++
    receiptNumber = `RCP-2026-${String(nextRecNum).padStart(6, '0')}`
  }
  return receiptNumber
}

async function nextCode(Model, field, prefix) {
  let nextNum = (await Model.countDocuments()) + 1
  let code = `${prefix}${String(nextNum).padStart(6, '0')}`
  while (await Model.findOne({ [field]: code })) {
    nextNum++
    code = `${prefix}${String(nextNum).padStart(6, '0')}`
  }
  return code
}

export function generateStateId() {
  return nextCode(State, 'stateId', 'ETY-STA-')
}

export function generateDistrictId() {
  return nextCode(District, 'districtId', 'ETY-DST-')
}

export function generateBlockId() {
  return nextCode(Block, 'blockId', 'ETY-BLK-')
}

export async function generateDepositId() {
  let nextDepNum = (await BankDeposit.countDocuments()) + 1
  let depositId = `DEP-2026-${String(nextDepNum).padStart(6, '0')}`
  while (await BankDeposit.findOne({ depositId })) {
    nextDepNum++
    depositId = `DEP-2026-${String(nextDepNum).padStart(6, '0')}`
  }
  return depositId
}
