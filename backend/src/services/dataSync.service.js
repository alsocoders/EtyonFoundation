import { Centre, Group, Customer, User } from '../models/index.js'
import bcrypt from 'bcryptjs'

export async function syncUsersAndPasswords() {
  try {
    const adminEmail = 'etyonfinance@gmail.com'
    let adminUser = await User.findOne({
      $or: [{ email: adminEmail }, { role: 'SUPER_ADMIN' }],
    })

    if (!adminUser) {
      const defaultPasswordHash = await bcrypt.hash('password123', 10)
      adminUser = await User.create({
        name: 'Etyon Foundation',
        employeeId: 'ETY-EMP-001',
        mobile: '9153971094',
        email: adminEmail,
        password: defaultPasswordHash,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        joiningDate: '01/01/2023',
      })
      console.log('[DataSync] Created Super Administrator account: Etyon Foundation')
    } else {
      adminUser.name = 'Etyon Foundation'
      // Only set a default password if current password is completely empty or not a valid bcrypt hash
      if (!adminUser.password || !adminUser.password.startsWith('$2')) {
        adminUser.password = await bcrypt.hash('password123', 10)
      }
      await adminUser.save()
      console.log('[DataSync] Verified Super Admin account: Etyon Foundation')
    }
  } catch (err) {
    console.error('[DataSync] Error synchronizing user credentials:', err)
  }
}

export async function syncCentresAndGroupsData() {
  try {
    // Resync live counts for existing Groups
    const allGroups = await Group.find({})
    for (const grp of allGroups) {
      const liveMemberCount = await Customer.countDocuments({ groupId: grp.groupId })
      grp.membersCount = liveMemberCount
      await grp.save()
    }

    // Resync live counts for existing Centres
    const allCentres = await Centre.find({})
    for (const cen of allCentres) {
      const liveGroupCount = await Group.countDocuments({ centreId: cen.centreId })
      const liveMemberCount = await Customer.countDocuments({ centreId: cen.centreId })
      cen.totalGroups = liveGroupCount
      cen.totalMembers = liveMemberCount
      await cen.save()
    }
  } catch (err) {
    console.error('[DataSync] Error synchronizing data:', err)
  }
}
