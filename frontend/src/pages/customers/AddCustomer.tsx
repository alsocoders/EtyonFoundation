import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  Building,
  CreditCard,
  FileText,
  AlertCircle,
  UploadCloud,
  FileCheck,
  X,
  Check,
  Loader2,
} from 'lucide-react'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { AddressFields, addressError, emptyAddress } from '@/components/common/AddressFields'
import { MediaPicker } from '@/components/common/media/MediaPicker'
import {
  useChildOptions,
  fetchCentresForBranch,
  fetchGroupsForCentre,
} from '@/hooks/useChildOptions'

export const AddCustomer: React.FC = () => {
  const {
    branches,
    currentUser,
    currentRole,
    addCustomer,
    checkCustomerDuplicates,
  } = useStore()

  const navigate = useNavigate()

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    photoUrl: '',
    fatherSpouseName: '',
    dob: '',
    age: 28,
    gender: 'FEMALE' as 'MALE' | 'FEMALE' | 'OTHER',
    ...emptyAddress(),
    mobileNumber: '',
    alternateNumber: '',

    // KYC
    aadhaarNumber: '',
    panNumber: '',
    voterId: '',
    kycStatus: 'PENDING' as const,

    // Bank
    bankName: '',
    accountNumber: '',
    ifsc: '',
    accountHolderName: '',

    // Organization — children stay empty until parent is chosen
    branchId: currentRole !== 'SUPER_ADMIN' && currentUser?.branchId ? currentUser.branchId : '',
    centreId: '',
    groupId: '',
    remarks: '',
  })

  // Selected Documents state
  const [uploadedDocs, setUploadedDocs] = useState<
    { name: string; type: any; fileName: string; fileUrl: string }[]
  >([])

  // Duplicate warning state
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [assignedFieldOfficer, setAssignedFieldOfficer] = useState(currentUser.name || 'Field Officer')

  const {
    options: centreOptions,
    loading: centresLoading,
    enabled: centresEnabled,
  } = useChildOptions(formData.branchId, fetchCentresForBranch)

  const {
    options: groupOptions,
    loading: groupsLoading,
    enabled: groupsEnabled,
  } = useChildOptions(formData.centreId, fetchGroupsForCentre)

  const handleBranchChange = (branchId: string) => {
    setFormData((prev) => ({
      ...prev,
      branchId,
      centreId: '',
      groupId: '',
    }))
    setAssignedFieldOfficer(currentUser.name || 'Field Officer')
  }

  const handleCentreChange = async (centreId: string) => {
    setFormData((prev) => ({
      ...prev,
      centreId,
      groupId: '',
    }))
    try {
      const centre = await api.centres.getById(centreId)
      setAssignedFieldOfficer(centre?.fieldOfficerName || currentUser.name || 'Field Officer')
    } catch {
      setAssignedFieldOfficer(currentUser.name || 'Field Officer')
    }
  }

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setDuplicateWarning(null)
  }

  // Realtime duplicate check on blur
  const handleCheckDuplicates = () => {
    const dupCheck = checkCustomerDuplicates({
      mobileNumber: formData.mobileNumber,
      aadhaarNumber: formData.aadhaarNumber,
      panNumber: formData.panNumber,
      accountNumber: formData.accountNumber,
    })

    if (dupCheck.isDuplicate) {
      setDuplicateWarning(dupCheck.message || 'Duplicate data detected')
      toast.warning(dupCheck.message)
      return false
    }
    setDuplicateWarning(null)
    return true
  }

  // Dynamic media & document handlers
  const handleDocumentChange = (docName: string, docType: string, defaultFileName: string, url: string) => {
    if (!url) {
      setUploadedDocs((prev) => prev.filter((d) => d.type !== docType))
      if (docType === 'PHOTO') {
        setFormData((prev) => ({ ...prev, photoUrl: '' }))
      }
    } else {
      const rawName = url.split('/').pop()?.split('?')[0] || defaultFileName
      const cleanName = rawName.length > 0 ? rawName : defaultFileName
      setUploadedDocs((prev) => [
        ...prev.filter((d) => d.type !== docType),
        { name: docName, type: docType, fileName: cleanName, fileUrl: url },
      ])
      if (docType === 'PHOTO') {
        setFormData((prev) => ({ ...prev, photoUrl: url }))
      }
    }
  }

  const photoDoc = uploadedDocs.find((d) => d.type === 'PHOTO')
  const aadhaarDoc = uploadedDocs.find((d) => d.type === 'AADHAAR')
  const panDoc = uploadedDocs.find((d) => d.type === 'PAN')
  const passbookDoc = uploadedDocs.find((d) => d.type === 'PASSBOOK')

  const handleAddSampleDoc = (type: any) => {
    const docName = `${formData.fullName || 'Customer'}_${type.replace(/\s+/g, '_')}.pdf`
    setUploadedDocs((prev) => [
      ...prev,
      {
        name: `${type} Copy`,
        type,
        fileName: docName,
        fileUrl: '#',
      },
    ])
    toast.success(`${type} attached`)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.fullName.trim()) {
      toast.error('Customer full name is required')
      return
    }
    if (!formData.mobileNumber.trim() || formData.mobileNumber.length < 10) {
      toast.error('Valid 10-digit mobile number is required')
      return
    }
    if (!formData.aadhaarNumber.trim()) {
      toast.error('Aadhaar number is required')
      return
    }

    // Run duplicate check
    const dupCheck = checkCustomerDuplicates({
      mobileNumber: formData.mobileNumber,
      aadhaarNumber: formData.aadhaarNumber,
      panNumber: formData.panNumber,
      accountNumber: formData.accountNumber,
    })

    if (dupCheck.isDuplicate) {
      setDuplicateWarning(dupCheck.message || 'Duplicate data detected')
      toast.error(dupCheck.message)
      return
    }

    const effectiveBranchId = currentRole !== 'SUPER_ADMIN' ? currentUser?.branchId : formData.branchId
    const branch = branches.find((b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId)
    if (!branch || !formData.centreId || !formData.groupId) {
      toast.error('Select branch, then centre, then group')
      return
    }
    const placeError = addressError(formData)
    if (placeError) {
      toast.error(placeError)
      return
    }

    setIsSubmitting(true)
    try {
      const [centre, group] = await Promise.all([
        api.centres.getById(formData.centreId),
        api.groups.getById(formData.groupId),
      ])
      if (!centre || !group) {
        toast.error('Selected centre or group was not found')
        setIsSubmitting(false)
        return
      }

      const foId =
        currentRole === 'FIELD_OFFICER'
          ? currentUser.employeeId || currentUser.id
          : centre?.fieldOfficerId || currentUser.id
      const foName =
        currentRole === 'FIELD_OFFICER'
          ? currentUser.name
          : centre?.fieldOfficerName || currentUser.name

      const todayStr = new Date().toLocaleDateString('en-GB')
      const newCustomer = await addCustomer({
        fullName: formData.fullName,
        photoUrl: formData.photoUrl || uploadedDocs.find((d) => d.type === 'PHOTO')?.fileUrl || '',
        fatherSpouseName: formData.fatherSpouseName || 'Guardian',
        dob: formData.dob || '01/01/1995',
        age: Number(formData.age) || 30,
        gender: formData.gender,
        address: formData.addressLine1,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        stateId: formData.stateId,
        stateName: formData.stateName,
        districtId: formData.districtId,
        districtName: formData.districtName,
        blockId: formData.blockId,
        blockName: formData.blockName,
        pincode: formData.pincode,
        mobileNumber: formData.mobileNumber,
        alternateNumber: formData.alternateNumber,

        aadhaarNumber: formData.aadhaarNumber,
        panNumber: formData.panNumber || 'NA',
        voterId: formData.voterId,
        kycStatus: uploadedDocs.length >= 2 ? 'VERIFIED' : 'PENDING',

        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc,
        accountHolderName: formData.accountHolderName || formData.fullName,

        branchId: branch.branchId || branch.id,
        branchName: branch.name,
        centreId: centre.centreId || centre.id,
        centreName: centre.name,
        groupId: group.groupId || group.id,
        groupName: group.name,
        groupLeaderName: group.groupLeaderName,
        fieldOfficerId: foId,
        fieldOfficerName: foName,

        remarks: formData.remarks,
        documents: uploadedDocs.map((d, idx) => ({
          id: `doc-${Date.now()}-${idx}`,
          customerId: '',
          name: d.name,
          type: d.type,
          fileName: d.fileName,
          fileUrl: d.fileUrl,
          uploadDate: todayStr,
          uploadedBy: currentUser.name,
          verificationStatus: 'PENDING' as const,
        })),
      })

      toast.success(
        `Customer registered successfully! Customer ID: ${newCustomer.customerId}`
      )
      navigate(`/customers/profile/${newCustomer.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Failed to register customer')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Add customer
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Branch, centre, group, then the customer
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => navigate('/customers')}
          className="h-8 text-xs self-start sm:self-auto cursor-pointer"
        >
          All customers
        </Button>
      </div>

      {duplicateWarning && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
          <div className="font-medium">{duplicateWarning}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Section 1: Basic Information */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs">
                1
              </span>
              Basic Personal Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Row 1: Full Name (1/2) + Father/Spouse Name (1/2) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name (As per Aadhaar) *</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleFieldChange('fullName', e.target.value)}
                  placeholder="e.g. Meena Devi"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fatherSpouseName">Father / Husband Name *</Label>
                <Input
                  id="fatherSpouseName"
                  value={formData.fatherSpouseName}
                  onChange={(e) => handleFieldChange('fatherSpouseName', e.target.value)}
                  placeholder="e.g. Rajendra Sharma"
                />
              </div>
            </div>

            {/* Row 2: DOB (1/3) + Age (1/3) + Gender (1/3) of equal height */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dob">Date of Birth</Label>
                <Input
                  id="dob"
                  type="date"
                  value={formData.dob}
                  onChange={(e) => handleFieldChange('dob', e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="age">Age (Years) *</Label>
                <Input
                  id="age"
                  type="number"
                  value={formData.age}
                  onChange={(e) => handleFieldChange('age', e.target.value)}
                  min={18}
                  max={65}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gender">Gender *</Label>
                <Select
                  value={formData.gender}
                  onValueChange={(val) => handleFieldChange('gender', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Gender" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <AddressFields value={formData} onChange={(next) => setFormData((prev) => ({ ...prev, ...next }))} />
          </CardContent>
        </Card>

        {/* Section 2: Contact & Identification (With Duplicate Checks) */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs">
                2
              </span>
              Contact & KYC Identification (Duplicate Validated)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Row 1: Mobile (1/2) + Alternate Mobile (1/2) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mobileNumber">Mobile Number *</Label>
                <Input
                  id="mobileNumber"
                  value={formData.mobileNumber}
                  onChange={(e) => handleFieldChange('mobileNumber', e.target.value)}
                  onBlur={handleCheckDuplicates}
                  placeholder="10-digit mobile"
                  maxLength={10}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alternateNumber">Alternate Mobile Number</Label>
                <Input
                  id="alternateNumber"
                  value={formData.alternateNumber}
                  onChange={(e) => handleFieldChange('alternateNumber', e.target.value)}
                  placeholder="Family member phone"
                  maxLength={10}
                />
              </div>
            </div>

            {/* Row 2: Aadhaar (1/3) + PAN (1/3) + Voter ID (1/3) of equal height */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="aadhaarNumber">Aadhaar Number (12 Digits) *</Label>
                <Input
                  id="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={(e) => handleFieldChange('aadhaarNumber', e.target.value)}
                  onBlur={handleCheckDuplicates}
                  placeholder="XXXX XXXX XXXX"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="panNumber">PAN Number</Label>
                <Input
                  id="panNumber"
                  value={formData.panNumber}
                  onChange={(e) => handleFieldChange('panNumber', e.target.value.toUpperCase())}
                  onBlur={handleCheckDuplicates}
                  placeholder="ABCDE1234F"
                  maxLength={10}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="voterId">Voter ID Card Number (Optional)</Label>
                <Input
                  id="voterId"
                  value={formData.voterId}
                  onChange={(e) => handleFieldChange('voterId', e.target.value)}
                  placeholder="e.g. BR/34/210/XXXXXX"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Centre, Group & Hierarchy Assignment */}
        <Card className="border border-slate-200 shadow-2xs">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                  3
                </span>
                Branch, Centre & Group Assignment
              </span>
              <span className="text-[11px] font-normal text-slate-500">
                Branch, centre and group
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Branch *</Label>
              <ApnaSelect
                value={formData.branchId}
                onChange={handleBranchChange}
                options={branches.map((b) => ({ value: b.branchId || b.id, label: b.name }))}
                placeholder="Select branch"
                disabled={currentRole !== 'SUPER_ADMIN'}
                searchable={branches.length > 8}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Centre *</Label>
              <ApnaSelect
                value={formData.centreId}
                onChange={handleCentreChange}
                options={centreOptions}
                placeholder={
                  !centresEnabled
                    ? 'Select branch first'
                    : centresLoading
                      ? 'Loading centres...'
                      : centreOptions.length === 0
                        ? 'No centres in this branch'
                        : 'Select centre'
                }
                disabled={!centresEnabled || centresLoading}
                searchable={centreOptions.length > 5}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Group *</Label>
              <ApnaSelect
                value={formData.groupId}
                onChange={(val) => handleFieldChange('groupId', val)}
                options={groupOptions}
                placeholder={
                  !groupsEnabled
                    ? 'Select centre first'
                    : groupsLoading
                      ? 'Loading groups...'
                      : groupOptions.length === 0
                        ? 'No groups in this centre'
                        : 'Select group'
                }
                disabled={!groupsEnabled || groupsLoading}
                searchable={groupOptions.length > 5}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Field officer</Label>
              <div className="h-9 px-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-800">
                <span className="truncate">{assignedFieldOfficer}</span>
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-mono">Assigned</span>
              </div>
              <p className="text-[10px] text-slate-400">Assigned officer for this centre's field operations</p>
            </div>
          </CardContent>
        </Card>

        {/* Section 4: Bank Account Details */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs">
                4
              </span>
              Bank Details for Direct Loan Disbursement
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bankName">Bank Name *</Label>
              <Input
                id="bankName"
                value={formData.bankName}
                onChange={(e) => handleFieldChange('bankName', e.target.value)}
                placeholder="e.g. State Bank of India"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="accountHolderName">Account Holder Name *</Label>
              <Input
                id="accountHolderName"
                value={formData.accountHolderName}
                onChange={(e) => handleFieldChange('accountHolderName', e.target.value)}
                placeholder="As printed on passbook"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="accountNumber">Account Number *</Label>
              <Input
                id="accountNumber"
                value={formData.accountNumber}
                onChange={(e) => handleFieldChange('accountNumber', e.target.value)}
                onBlur={handleCheckDuplicates}
                placeholder="Bank account number"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ifsc">IFSC Code *</Label>
              <Input
                id="ifsc"
                value={formData.ifsc}
                onChange={(e) => handleFieldChange('ifsc', e.target.value.toUpperCase())}
                placeholder="SBIN0001254"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 5: Documents Attachment (Media Library Integration) */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                  5
                </span>
                Attach KYC & Identification Documents (Media Library)
              </CardTitle>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">
                  {uploadedDocs.length} of 4 Required Documents Attached
                </span>
                {uploadedDocs.length >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200/60">
                    <Check className="h-3 w-3 stroke-3" />
                    Ready for KYC Verification
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* 2 Pickers Per Row for spacious, modern card display */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <MediaPicker
                label="Customer Photograph *"
                category="photo"
                placeholder="Upload Customer Passport Photo"
                value={photoDoc?.fileUrl || formData.photoUrl || ''}
                fileName={photoDoc?.fileName || (formData.photoUrl ? 'customer_photo.jpg' : '')}
                onChange={(url) =>
                  handleDocumentChange('Customer Photo', 'PHOTO', 'customer_photo.jpg', url)
                }
              />
              <MediaPicker
                label="Aadhaar Card (Front/Back) *"
                category="kyc"
                placeholder="Upload Aadhaar Card (PDF / Photo)"
                value={aadhaarDoc?.fileUrl || ''}
                fileName={aadhaarDoc?.fileName || 'aadhaar_card.jpg'}
                onChange={(url) =>
                  handleDocumentChange('Aadhaar Card', 'AADHAAR', 'aadhaar_card.jpg', url)
                }
              />
              <MediaPicker
                label="PAN Card Document"
                category="kyc"
                placeholder="Upload PAN Card Document"
                value={panDoc?.fileUrl || ''}
                fileName={panDoc?.fileName || 'pan_card.jpg'}
                onChange={(url) =>
                  handleDocumentChange('PAN Card', 'PAN', 'pan_card.jpg', url)
                }
              />
              <MediaPicker
                label="Bank Passbook / Cheque *"
                category="document"
                placeholder="Upload Bank Passbook / Cheque Copy"
                value={passbookDoc?.fileUrl || ''}
                fileName={passbookDoc?.fileName || 'bank_passbook.jpg'}
                onChange={(url) =>
                  handleDocumentChange('Bank Passbook', 'PASSBOOK', 'bank_passbook.jpg', url)
                }
              />
            </div>

            {/* Attached Documents Audit Summary */}
            {uploadedDocs.length > 0 ? (
              <div className="divide-y divide-slate-100 border border-slate-200/90 rounded-xl bg-slate-50/50 overflow-hidden shadow-2xs">
                <div className="bg-slate-100/70 px-3.5 py-2 text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                  <span>Attached Documents Bundle</span>
                  <span>{uploadedDocs.length} File{uploadedDocs.length > 1 ? 's' : ''} Ready</span>
                </div>
                {uploadedDocs.map((doc, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-white transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60 shrink-0">
                        <FileCheck className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block truncate">{doc.name}</span>
                        <span className="text-slate-400 block text-[11px] font-mono truncate">{doc.fileName}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/60">
                        Pending KYC Review
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDocumentChange(doc.name, doc.type, doc.fileName, '')}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Remove file"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                No documents attached yet. Click the buttons above to attach customer photo, Aadhaar, PAN, and passbook.
              </p>
            )}
          </CardContent>
          <CardFooter className="flex justify-between border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/customers')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Registering Customer...</span>
                </>
              ) : (
                <span>Register Customer & Generate ID</span>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
