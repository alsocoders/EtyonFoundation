/**
 * Enforces strict branch-level multi-tenant data isolation.
 * - Each branch can have MULTIPLE Branch Managers, MULTIPLE Accountants, and MULTIPLE Field Officers.
 * - Any operator assigned to a branch (regardless of how many staff share that role) sees and operates
 *   ONLY on records belonging to their branch (branchId).
 * - SUPER_ADMIN has global visibility across all branches and can filter by ?branchId=...
 */
export function getBranchFilter(request) {
  const user = request.user

  // Super Admin: global access, can filter by ?branchId=... or view all
  if (!user || user.role === 'SUPER_ADMIN') {
    const qBranch = request.query?.branchId
    if (qBranch && qBranch !== 'all') {
      return { branchId: qBranch }
    }
    return {}
  }

  // Branch Staff (Any Branch Manager, Accountant, or Field Officer in that branch):
  // Strictly locked to their assigned branch.
  if (!user.branchId) return { branchId: '__no_branch__' }
  const branchId = user.branchId
  const filter = { branchId }

  // If a specific Field Officer filter is requested within this branch, apply it
  if (request.query?.fieldOfficerId) {
    filter.fieldOfficerId = request.query.fieldOfficerId
  }

  return filter
}

/**
 * Validates that an existing document belongs to the requesting user's branch.
 * Multiple managers or staff in the same branch are authorized.
 * Throws a 403 Forbidden reply if a cross-branch operation is attempted.
 */
export function assertBranchAccess(request, reply, document, entityName = 'Record') {
  const user = request.user
  if (!user || user.role === 'SUPER_ADMIN') return true

  if (!user.branchId) {
    reply.status(403).send({
      error: 'Forbidden',
      message: 'Your login has no branch. Ask a Super Admin to assign a branch before continuing.',
    })
    return false
  }
  const userBranchId = user.branchId
  const docBranchId = document.branchId

  if (docBranchId && docBranchId !== userBranchId) {
    reply.status(403).send({
      error: 'Forbidden',
      message: `Access denied. This ${entityName} belongs to branch '${document.branchName || docBranchId}'. You can only operate on records from your assigned branch '${user.branchName || userBranchId}'.`,
    })
    return false
  }
  return true
}

const BRANCH_NAME_MAP = {
  'br-patna': 'Patna Main Branch',
  'br-danapur': 'Danapur Branch',
  'br-phulwari': 'Phulwari Sharif Branch',
  'br-gaya': 'Gaya Central Branch',
  'br-muzaffarpur': 'Muzaffarpur Branch',
  'br-bhagalpur': 'Bhagalpur Branch',
}

/**
 * Attaches the authenticated user's branch metadata to new entity payloads,
 * ensuring all records created by any branch staff member are automatically stamped with their branch.
 */
export function enforceBranchCreation(request, data) {
  const user = request.user
  if (!user || user.role === 'SUPER_ADMIN') {
    return data
  }

  if (!user.branchId) {
    return { ...data, branchId: '', branchName: '' }
  }

  // Non-Super Admins MUST create records inside their assigned branch
  const branchId = user.branchId
  const branchName = user.branchName || ''

  const enforced = {
    ...data,
    branchId,
    branchName,
  }

  // If Field Officer is creating, strictly bind their FO details automatically
  if (user.role === 'FIELD_OFFICER') {
    enforced.fieldOfficerId = user.employeeId || user.id || 'EMP-FO'
    enforced.fieldOfficerName = user.name || 'Field Officer'
  }

  return enforced
}
