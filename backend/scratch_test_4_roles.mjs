const BASE = 'http://localhost:5001/api'

async function check4Roles() {
  console.log('====================================================')
  console.log('1. INSPECTING 4 ROLES ACCOUNTS IN DATABASE')
  console.log('====================================================')
  const uRes = await fetch(`${BASE}/users`)
  const users = await uRes.json()
  
  const roles = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FIELD_OFFICER']
  const accounts = {}

  for (const role of roles) {
    const found = users.find((u) => u.role === role)
    if (found) {
      accounts[role] = found
      console.log(`[FOUND] ${role.padEnd(16)} -> ${found.name} (${found.email}) | EmpID: ${found.employeeId} | Branch: ${found.branchId || 'HQ'}`)
    } else {
      console.error(`[MISSING] No user with role ${role} found!`)
    }
  }

  console.log('\n====================================================')
  console.log('2. TESTING LOGIN FOR ALL 4 ROLES VIA /auth/login')
  console.log('====================================================')

  const sessions = {}
  for (const [role, acc] of Object.entries(accounts)) {
    // Try login by email
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: acc.email, password: 'password123' }),
    })
    const data = await res.json()
    if (res.ok && data.token) {
      sessions[role] = { token: data.token, user: data.user }
      console.log(`[LOGIN SUCCESS] ${role.padEnd(16)} -> 200 OK | JWT Token received | User: ${data.user.name}`)
    } else {
      console.error(`[LOGIN FAILED] ${role.padEnd(16)} -> Status: ${res.status} | Error:`, data)
    }

    // Try login by employeeId
    const resEmp = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: acc.employeeId, password: 'password123' }),
    })
    const dataEmp = await resEmp.json()
    if (resEmp.ok && dataEmp.token) {
      console.log(`  └─> Employee ID Login: 200 OK (${acc.employeeId})`)
    } else {
      console.error(`  └─> Employee ID Login Failed: ${resEmp.status}`, dataEmp)
    }
  }

  console.log('\n====================================================')
  console.log('3. TESTING ROLE-SPECIFIC APIS & ACCESS PRIVILEGES')
  console.log('====================================================')

  // Role 1: SUPER_ADMIN
  console.log('\n--> Testing SUPER_ADMIN endpoints:')
  const saToken = sessions['SUPER_ADMIN']?.token
  const saStatsRes = await fetch(`${BASE}/stats/super-admin`, { headers: { Authorization: `Bearer ${saToken}` } })
  const saStats = await saStatsRes.json()
  console.log('  Super Admin Stats (200):', saStatsRes.status, `Branches: ${saStats.totalBranches}, Customers: ${saStats.totalCustomers}, Disbursed: ₹${saStats.totalDisbursed}`)
  const auditRes = await fetch(`${BASE}/audit-logs?limit=5`, { headers: { Authorization: `Bearer ${saToken}` } })
  console.log('  Audit Logs List (200):', auditRes.status, 'Entries:', (await auditRes.json()).length)
  const settingsRes = await fetch(`${BASE}/settings`, { headers: { Authorization: `Bearer ${saToken}` } })
  console.log('  System Settings (200):', settingsRes.status, 'Min Rate:', (await settingsRes.json()).minAnnualInterestRate + '%')

  // Role 2: BRANCH_MANAGER
  console.log('\n--> Testing BRANCH_MANAGER endpoints:')
  const bmToken = sessions['BRANCH_MANAGER']?.token
  const bmBranchId = accounts['BRANCH_MANAGER']?.branchId || 'br-patna'
  const bmStatsRes = await fetch(`${BASE}/stats/branch/${bmBranchId}`, { headers: { Authorization: `Bearer ${bmToken}` } })
  const bmStats = await bmStatsRes.json()
  console.log('  Branch Stats (200):', bmStatsRes.status, `Branch Customers: ${bmStats.totalCustomers}, Active Loans: ${bmStats.activeLoansCount}, Pending Approval: ${bmStats.pendingApproval}`)
  const bmAppsRes = await fetch(`${BASE}/loans/applications?branchId=${bmBranchId}&status=FO_VERIFIED`, { headers: { Authorization: `Bearer ${bmToken}` } })
  console.log('  Pending Loan Approvals for Branch (200):', bmAppsRes.status, 'Count:', (await bmAppsRes.json()).length)

  // Role 3: ACCOUNTANT
  console.log('\n--> Testing ACCOUNTANT endpoints:')
  const accToken = sessions['ACCOUNTANT']?.token
  const accBranchId = accounts['ACCOUNTANT']?.branchId || 'br-patna'
  const accStatsRes = await fetch(`${BASE}/stats/accountant/${accBranchId}`, { headers: { Authorization: `Bearer ${accToken}` } })
  const accStats = await accStatsRes.json()
  console.log('  Accountant Stats (200):', accStatsRes.status, `Today Cash Collection: ₹${accStats.cashCollection}, Closing Cash: ₹${accStats.closingCash}`)
  const bankDepRes = await fetch(`${BASE}/bank-deposits?branchId=${accBranchId}`, { headers: { Authorization: `Bearer ${accToken}` } })
  console.log('  Bank Deposits List (200):', bankDepRes.status, 'Count:', (await bankDepRes.json()).length)
  const reconRes = await fetch(`${BASE}/reconciliations?branchId=${accBranchId}`, { headers: { Authorization: `Bearer ${accToken}` } })
  console.log('  Reconciliation List (200):', reconRes.status, 'Count:', (await reconRes.json()).length)

  // Role 4: FIELD_OFFICER
  console.log('\n--> Testing FIELD_OFFICER endpoints:')
  const foToken = sessions['FIELD_OFFICER']?.token
  const foId = accounts['FIELD_OFFICER']?.employeeId || accounts['FIELD_OFFICER']?.id || 'ETY-EMP-004'
  const foStatsRes = await fetch(`${BASE}/stats/field-officer/${foId}`, { headers: { Authorization: `Bearer ${foToken}` } })
  const foStats = await foStatsRes.json()
  console.log('  Field Officer Stats (200):', foStatsRes.status, `Assigned Customers: ${foStats.assignedCustomers}, Today Due: ₹${foStats.todayDueAmount}`)
  const foCentresRes = await fetch(`${BASE}/centres?fieldOfficerId=${foId}`, { headers: { Authorization: `Bearer ${foToken}` } })
  console.log('  FO Assigned Centres (200):', foCentresRes.status, 'Count:', (await foCentresRes.json()).length)
  const foDueRes = await fetch(`${BASE}/collections/today-due?fieldOfficerId=${foId}`, { headers: { Authorization: `Bearer ${foToken}` } })
  console.log('  FO Today Due List (200/404):', foDueRes.status)

  console.log('\n====================================================')
  console.log('ALL 4 ROLES BACKEND VERIFICATION COMPLETED')
  console.log('====================================================')
}

check4Roles().catch((err) => {
  console.error('FAILED:', err)
  process.exit(1)
})
