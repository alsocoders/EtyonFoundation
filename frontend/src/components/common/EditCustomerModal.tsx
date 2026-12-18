import React, { useState, useEffect } from 'react'
import { PanelFormDialog } from '@/components/common/PanelFormDialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { AddressFields, addressError, addressFrom, emptyAddress } from '@/components/common/AddressFields'
import { useStore } from '@/services/store'
import { Customer } from '@/types'
import { toast } from 'sonner'
import {
  useChildOptions,
  fetchCentresForBranch,
  fetchGroupsForCentre,
} from '@/hooks/useChildOptions'
function toDateInput(value: string) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10)
  const match = value.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/)
  if (!match) return ''
  const [, day, month, year] = match
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}


interface EditCustomerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer | null
  onSuccess?: () => void
}

export const EditCustomerModal: React.FC<EditCustomerModalProps> = ({
  open,
  onOpenChange,
  customer,
  onSuccess,
}) => {
  const { updateCustomer, branches, currentRole, currentUser } = useStore()
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    fullName: '',
    photoUrl: '',
    fatherSpouseName: '',
    dob: '',
    age: 30,
    gender: 'FEMALE' as 'MALE' | 'FEMALE' | 'OTHER',
    ...emptyAddress(),
    mobileNumber: '',
    alternateNumber: '',
    aadhaarNumber: '',
    panNumber: '',
    voterId: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    accountHolderName: '',
    branchId: '',
    branchName: '',
    centreId: '',
    centreName: '',
    groupId: '',
    groupName: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'PENDING_KYC',
    kycStatus: 'PENDING' as 'PENDING' | 'VERIFIED' | 'REJECTED',
    remarks: '',
  })

  useEffect(() => {
    if (customer) {
      setFormData({
        fullName: customer.fullName || '',
        photoUrl: customer.photoUrl || '',
        fatherSpouseName: customer.fatherSpouseName || '',
        dob: toDateInput(customer.dob || ''),
        age: customer.age || 30,
        gender: customer.gender || 'FEMALE',
        ...addressFrom(customer),
        mobileNumber: customer.mobileNumber || '',
        alternateNumber: customer.alternateNumber || '',
        aadhaarNumber: customer.aadhaarNumber || '',
        panNumber: customer.panNumber || '',
        voterId: customer.voterId || '',
        bankName: customer.bankName || '',
        accountNumber: customer.accountNumber || '',
        ifsc: customer.ifsc || '',
        accountHolderName: customer.accountHolderName || customer.fullName || '',
        branchId: customer.branchId || '',
        branchName: customer.branchName || '',
        centreId: customer.centreId || '',
        centreName: customer.centreName || '',
        groupId: customer.groupId || '',
        groupName: customer.groupName || '',
        status: customer.status || 'ACTIVE',
        kycStatus: customer.kycStatus || 'PENDING',
        remarks: customer.remarks || '',
      })
    }
  }, [customer, open])

  const {
    options: centreOptions,
    loading: centresLoading,
    enabled: centresEnabled,
  } = useChildOptions(open ? formData.branchId : '', fetchCentresForBranch)

  const {
    options: groupOptions,
    loading: groupsLoading,
    enabled: groupsEnabled,
  } = useChildOptions(open ? formData.centreId : '', fetchGroupsForCentre)

  const handleBranchChange = (branchId: string) => {
    const selectedBranch = branches.find((b) => b.id === branchId || (b as any).branchId === branchId)
    setFormData((prev) => ({
      ...prev,
      branchId,
      branchName: selectedBranch?.name || prev.branchName,
      centreId: '',
      centreName: '',
      groupId: '',
      groupName: '',
    }))
  }

  const handleCentreChange = (centreId: string) => {
    const selectedCentre = centreOptions.find((c) => c.value === centreId)
    setFormData((prev) => ({
      ...prev,
      centreId,
      centreName: selectedCentre?.label || prev.centreName,
      groupId: '',
      groupName: '',
    }))
  }

  const handleGroupChange = (groupId: string) => {
    const selectedGroup = groupOptions.find((g) => g.value === groupId)
    setFormData((prev) => ({
      ...prev,
      groupId,
      groupName: selectedGroup?.label || prev.groupName,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return

    if (!formData.fullName.trim()) {
      toast.error('Full Name is required')
      return
    }
    if (!formData.mobileNumber.trim()) {
      toast.error('Mobile Number is required')
      return
    }
    const placeError = addressError(formData)
    if (placeError) {
      toast.error(placeError)
      return
    }

    setLoading(true)
    try {
      const targetId = customer.customerId || customer.id || (customer as any)._id
      const finalPayload = {
        ...formData,
        address: formData.addressLine1,
        ...(currentRole !== 'SUPER_ADMIN'
          ? {
              branchId: currentUser?.branchId || customer.branchId,
              branchName: currentUser?.branchName || customer.branchName,
            }
          : {}),
      }
      await updateCustomer(targetId, finalPayload)
      toast.success(`Customer "${formData.fullName}" (${targetId}) updated successfully!`)
      onOpenChange(false)
      onSuccess?.()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update customer details')
    } finally {
      setLoading(false)
    }
  }

  if (!customer) return null

  return (
    <PanelFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        <div className="flex items-center gap-2">
          <span>Edit Customer Details</span>
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
            {customer.customerId}
          </span>
        </div>
      }
      description="Name, contact, KYC, bank and centre."
      onSubmit={handleSubmit}
      submitLabel="Save changes"
      loading={loading}
      size="4xl"
    >
      <div className="space-y-3">
        {/* Section 1: Basic Information */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-900">Personal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Full Name *</Label>
              <Input
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="Customer name"
                required
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Father / Spouse Name</Label>
              <Input
                value={formData.fatherSpouseName}
                onChange={(e) => setFormData({ ...formData, fatherSpouseName: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="S/O or W/O name"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Gender</Label>
              <ApnaSelect
                value={formData.gender}
                onChange={(val) => setFormData({ ...formData, gender: val as any })}
                options={[
                  { value: 'FEMALE', label: 'Female' },
                  { value: 'MALE', label: 'Male' },
                  { value: 'OTHER', label: 'Other' },
                ]}
                triggerClassName="h-8.5 bg-white text-xs mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Date of Birth</Label>
              <Input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Age (Years)</Label>
              <Input
                type="number"
                min="18"
                max="80"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                className="h-8.5 bg-white text-xs mt-1"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Account Status</Label>
              <ApnaSelect
                value={formData.status}
                onChange={(val) => setFormData({ ...formData, status: val as any })}
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'INACTIVE', label: 'Inactive / Suspended' },
                  { value: 'PENDING_KYC', label: 'Pending KYC' },
                ]}
                triggerClassName="h-8.5 bg-white text-xs mt-1"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Contact & Address */}
        <section className="space-y-3 border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold text-slate-900">Contact</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Primary Mobile Number *</Label>
              <Input
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="10-digit mobile"
                maxLength={10}
                required
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Alternate Phone</Label>
              <Input
                value={formData.alternateNumber}
                onChange={(e) => setFormData({ ...formData, alternateNumber: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="Optional emergency number"
                maxLength={10}
              />
            </div>
          </div>
          <AddressFields value={formData} onChange={(next) => setFormData((prev) => ({ ...prev, ...next }))} />
        </section>

        {/* Section 3: Identity & KYC Documents */}
        <section className="space-y-3 border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold text-slate-900">KYC</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Aadhaar Number</Label>
              <Input
                value={formData.aadhaarNumber}
                disabled
                className="h-8.5 bg-slate-100 text-xs mt-1 font-mono cursor-not-allowed text-slate-600"
                title="Aadhaar number is permanently locked for audit safety"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">PAN Number</Label>
              <Input
                value={formData.panNumber}
                onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                className="h-8.5 bg-white text-xs mt-1 font-mono uppercase"
                placeholder="ABCDE1234F"
                maxLength={10}
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Voter ID Number</Label>
              <Input
                value={formData.voterId}
                onChange={(e) => setFormData({ ...formData, voterId: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="BR/34/210/XXXX"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">KYC Status</Label>
              <ApnaSelect
                value={formData.kycStatus}
                onChange={(val) => setFormData({ ...formData, kycStatus: val as any })}
                options={[
                  { value: 'VERIFIED', label: 'Verified & Approved' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'REJECTED', label: 'Rejected' },
                ]}
                triggerClassName="h-8.5 bg-white text-xs mt-1"
              />
            </div>
          </div>
        </section>

        {/* Section 4: Bank Account Details */}
        <section className="space-y-3 border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold text-slate-900">Bank</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Bank Name</Label>
              <Input
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="e.g. State Bank of India"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Account Number</Label>
              <Input
                value={formData.accountNumber}
                onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1 font-mono"
                placeholder="e.g. 30894567891"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">IFSC Code</Label>
              <Input
                value={formData.ifsc}
                onChange={(e) => setFormData({ ...formData, ifsc: e.target.value.toUpperCase() })}
                className="h-8.5 bg-white text-xs mt-1 font-mono uppercase"
                placeholder="SBIN0001234"
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Account Holder Name</Label>
              <Input
                value={formData.accountHolderName}
                onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                className="h-8.5 bg-white text-xs mt-1"
                placeholder="Name as per bank passbook"
              />
            </div>
          </div>
        </section>

        {/* Section 5: Branch & Group Structure */}
        <section className="space-y-3 border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold text-slate-900">Centre and group</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Branch</Label>
              <ApnaSelect
                value={formData.branchId}
                onChange={handleBranchChange}
                disabled={currentRole !== 'SUPER_ADMIN'}
                options={branches.map((b) => ({
                  value: (b as any).branchId || b.id || '',
                  label: b.name,
                }))}
                placeholder="Select branch"
                triggerClassName="h-8.5 bg-white text-xs mt-1"
                placement="top"
                searchable={branches.length > 8}
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Centre</Label>
              <ApnaSelect
                value={formData.centreId}
                onChange={handleCentreChange}
                options={centreOptions}
                placeholder={
                  !centresEnabled
                    ? 'Select branch first'
                    : centresLoading
                      ? 'Loading...'
                      : centreOptions.length === 0
                        ? 'No centres'
                        : 'Select centre'
                }
                disabled={!centresEnabled || centresLoading}
                triggerClassName="h-8.5 bg-white text-xs mt-1"
                placement="top"
                searchable={centreOptions.length > 5}
              />
            </div>
            <div>
              <Label className="normal-case tracking-normal text-slate-600">Group</Label>
              <ApnaSelect
                value={formData.groupId}
                onChange={handleGroupChange}
                options={groupOptions}
                placeholder={
                  !groupsEnabled
                    ? 'Select centre first'
                    : groupsLoading
                      ? 'Loading...'
                      : groupOptions.length === 0
                        ? 'No groups'
                        : 'Select group'
                }
                disabled={!groupsEnabled || groupsLoading}
                triggerClassName="h-8.5 bg-white text-xs mt-1"
                placement="top"
                searchable={groupOptions.length > 5}
              />
            </div>
          </div>
        </section>

        <div className="border-t border-slate-100 pt-3">
          <Label className="normal-case tracking-normal text-slate-600">Notes</Label>
          <Input
            value={formData.remarks}
            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
            className="h-8.5 bg-white text-xs mt-1"
            placeholder="Special borrower notes or verification remarks"
          />
        </div>
      </div>
    </PanelFormDialog>
  )
}

export default EditCustomerModal
