import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import {
  User as UserIcon,
  Shield,
  KeyRound,
  Building2,
  Mail,
  Phone,
  Calendar,
  Eye,
  EyeOff,
  Copy,
  Check,
  Save,
  Lock,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'

export const ProfilePage: React.FC = () => {
  const { currentUser, updateUser, branches } = useStore()

  // Profile edit form state
  const [name, setName] = useState(currentUser?.name || '')
  const [email, setEmail] = useState(currentUser?.email || '')
  const [mobile, setMobile] = useState(currentUser?.mobile || '')
  const [alternatePhone, setAlternatePhone] = useState('')
  const [branchId, setBranchId] = useState(currentUser?.branchId || '')

  // Password change form state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  // Copy chip state
  const [copiedEmpId, setCopiedEmpId] = useState(false)

  const displayName = currentUser?.name || 'Staff Operator'
  const displayEmail = currentUser?.email || 'operator@etyonfoundation.org'
  const displayRole = (currentUser?.role || 'SUPER_ADMIN').replace(/_/g, ' ')
  const empId = currentUser?.employeeId || 'ETY-EMP-2026-001'

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleCopyEmpId = () => {
    navigator.clipboard.writeText(empId)
    setCopiedEmpId(true)
    toast.success(`Copied Employee ID: ${empId}`)
    setTimeout(() => setCopiedEmpId(false), 2000)
  }

  // Calculate password strength
  const calculatePasswordStrength = (pass: string) => {
    if (!pass) return 0
    let score = 0
    if (pass.length >= 6) score += 1
    if (pass.length >= 8) score += 1
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score += 1
    return score
  }

  const passwordStrength = calculatePasswordStrength(newPassword)
  const strengthLabels = ['Too Weak', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['bg-rose-500', 'bg-rose-400', 'bg-amber-400', 'bg-blue-500', 'bg-emerald-500']

  // Handle Profile Update
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Full name cannot be empty')
      return
    }

    if (currentUser?.id) {
      updateUser(currentUser.id, {
        name,
        email,
        mobile,
        branchId: branchId || currentUser.branchId,
        branchName: branches.find((b) => b.id === branchId)?.name || currentUser.branchName,
      })
      toast.success('Your operator profile has been successfully saved!')
    }
  }

  // Handle Password Update
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword) {
      toast.error('Please enter your current account password')
      return
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match')
      return
    }

    setIsChangingPassword(true)
    try {
      await api.auth.changePassword({ currentPassword, newPassword })
      toast.success('Your security password has been changed successfully!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      toast.error(err.message || 'Failed to change password. Please check your current password.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="space-y-4 w-full">
      <Tabs defaultValue="personal" className="w-full">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-semibold text-slate-900">{displayName}</h1>
                <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  {displayRole}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={handleCopyEmpId}
                  className="inline-flex items-center gap-1 font-mono text-slate-600 hover:text-blue-600 bg-slate-100 px-2 py-0.5 rounded transition-colors cursor-pointer"
                  title="Click to copy employee ID"
                >
                  <span>{empId}</span>
                  {copiedEmpId ? (
                    <Check className="size-3 text-emerald-600" />
                  ) : (
                    <Copy className="size-3 text-slate-400" />
                  )}
                </button>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-600">
                  <Mail className="size-3.5 text-slate-400" />
                  {displayEmail}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-600">
                  <Building2 className="size-3.5 text-slate-400" />
                  {currentUser?.branchName || 'HQ All Branches'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <TabsList className={sectionTabListClass}>
          <TabsTrigger value="personal" className={sectionTabClass}>
            <UserIcon className="mr-1.5 size-3.5" />
            Personal
          </TabsTrigger>
          <TabsTrigger value="security" className={sectionTabClass}>
            <KeyRound className="mr-1.5 size-3.5" />
            Security
          </TabsTrigger>
        </TabsList>
      </div>

        {/* TAB 1: PERSONAL & CONTACT INFORMATION */}
        <TabsContent value="personal" className="pt-3">
          <Card className="border border-slate-200 bg-white shadow-2xs">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
                <span>Profile</span>
                <span className="text-xs text-blue-700 font-semibold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {empId}
                </span>
              </CardTitle>
            </CardHeader>

            <form onSubmit={handleSaveProfile}>
              <CardContent className="pt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-name" className="text-xs font-semibold text-slate-700">Full Name *</Label>
                    <Input
                      id="prof-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rameshwar Singh"
                      className="text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prof-email" className="text-xs font-semibold text-slate-700">Official Email *</Label>
                    <Input
                      id="prof-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. rameshwar@etyonfoundation.org"
                      className="text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prof-mobile" className="text-xs font-semibold text-slate-700">Primary Mobile Number *</Label>
                    <Input
                      id="prof-mobile"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prof-alt-mobile" className="text-xs font-semibold text-slate-700">Alternate / WhatsApp Phone</Label>
                    <Input
                      id="prof-alt-mobile"
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      placeholder="e.g. +91 98765 43211 (Optional)"
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Role</Label>
                    <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700">
                      {displayRole}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Branch</Label>
                    <div className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center text-xs text-slate-700 font-medium">
                      <Building2 className="size-3.5 mr-2 text-slate-400" />
                      {currentUser?.branchName || 'HQ All Branches'}
                    </div>
                  </div>
                </div>

              </CardContent>

              <CardFooter className="border-t border-slate-100 pt-3 flex justify-end">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 cursor-pointer">
                  <Save className="size-3.5" />
                  Save Profile Details
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* TAB 2: SECURITY & PASSWORD CHANGE */}
        <TabsContent value="security" className="pt-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Change Password Form */}
            <Card className="md:col-span-2 border border-slate-200 bg-white shadow-2xs">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="size-4 text-blue-600" />
                  Change Account Password
                </CardTitle>
              </CardHeader>

              <form onSubmit={handleUpdatePassword}>
                <CardContent className="pt-4 space-y-4">
                  {/* Current Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="curr-pass" className="text-xs font-semibold text-slate-700">
                      Current Password *
                    </Label>
                    <div className="relative">
                      <Input
                        id="curr-pass"
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter your current password"
                        className="text-xs pr-9"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="new-pass" className="text-xs font-semibold text-slate-700">
                      New Password *
                    </Label>
                    <div className="relative">
                      <Input
                        id="new-pass"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="text-xs pr-9"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>

                    {/* Password Strength Meter */}
                    {newPassword && (
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Strength:</span>
                          <span className="font-semibold text-slate-700">
                            {strengthLabels[passwordStrength]}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`h-full flex-1 rounded-full transition-colors ${
                                passwordStrength >= step ? strengthColors[passwordStrength] : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="conf-pass" className="text-xs font-semibold text-slate-700">
                      Confirm New Password *
                    </Label>
                    <div className="relative">
                      <Input
                        id="conf-pass"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-type new password"
                        className="text-xs pr-9"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="border-t border-slate-100 pt-3 flex justify-end">
                  <Button
                    type="submit"
                    disabled={isChangingPassword}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="size-3.5" />
                    {isChangingPassword ? 'Updating...' : 'Update Password'}
                  </Button>
                </CardFooter>
              </form>
            </Card>

            {/* Security Status Card */}
            <div className="space-y-3">
              <Card className="border border-slate-200 bg-white p-4">
                <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                  <Shield className="size-4 text-emerald-600" />
                  Account Security Health
                </span>
                <p className="text-[11px] text-slate-500 mt-1">
                  Your operator profile is safeguarded by encrypted credentials and session authentication.
                </p>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Password Security</span>
                    <span className="font-semibold text-emerald-700">Encrypted</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Session Status</span>
                    <span className="font-semibold text-blue-700">Authorized & Active</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Activity Audit</span>
                    <span className="font-semibold text-emerald-700">Monitored</span>
                  </div>
                </div>
              </Card>

              <Card className="border border-slate-200 bg-white p-4">
                <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                  <Sparkles className="size-4 text-amber-500" />
                  Security Guidelines
                </span>
                <ul className="mt-2 space-y-1.5 text-[11px] text-slate-500 list-disc list-inside">
                  <li>Never share your credentials with field agents or borrowers.</li>
                  <li>Use a combination of letters, numbers, and symbols.</li>
                  <li>Log out when leaving the workstation unattended.</li>
                </ul>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default ProfilePage
