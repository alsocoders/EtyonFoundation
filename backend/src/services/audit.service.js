import { AuditLog } from '../models/index.js'
import { getTodayDateStr, getTimeStr } from '../utils/dateHelper.js'

export async function recordAudit({
  userId = 'SYSTEM',
  userName = 'System User',
  role = 'SYSTEM',
  module,
  action,
  recordId,
  oldValue,
  newValue,
  remarks,
}) {
  try {
    const log = new AuditLog({
      userId,
      userName,
      role,
      module,
      action,
      recordId,
      date: getTodayDateStr(),
      time: getTimeStr(),
      oldValue: oldValue ? String(oldValue) : undefined,
      newValue: newValue ? String(newValue) : undefined,
      remarks,
    })
    await log.save()
    return log
  } catch (e) {
    console.warn(`[AuditService] Failed to record audit log: ${e.message}`)
    return null
  }
}
