import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import {
  Building2,
  CreditCard,
  Save,
} from 'lucide-react'
import { api } from '@/services/api'
import { toast } from 'sonner'
import { FieldStackSkeleton } from '@/components/common/PageSkeletons'
import { AddressFields, addressError, emptyAddress } from '@/components/common/AddressFields'

export const SettingsPage: React.FC = () => {
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const [settings, setSettings] = useState({
    foundationName: 'Etyon Foundation',
    tagline: 'Empowering Communities Through Microfinance',
    registrationNumber: 'U65999BR2023NPL061234',
    address: 'Holding No. 42, Fraser Road, Patna, Bihar - 800001',
    ...emptyAddress(),
    contactNumber: '+91 612 2233445',
    email: 'info@etyonfoundation.org',
    receiptFooter: 'This is an official computer-generated receipt issued by Etyon Foundation.',

    paymentGateways: {
      upiId: 'etyon@icici',
      merchantName: 'Etyon Foundation',
      accountName: 'Etyon Microfinance Foundation',
      accountNumber: '001205001234',
      ifsc: 'ICIC0000012',
    },
  })

  useEffect(() => {
    api.settings
      .get()
      .then((data) => {
        if (data) {
          setSettings((prev) => ({
            ...prev,
            ...data,
            paymentGateways: { ...prev.paymentGateways, ...(data.paymentGateways || {}) },
          }))
        }
      })
      .catch((err) => {
        toast.error(err.message || 'Failed to load organization settings')
      })
      .finally(() => setLoaded(true))
  }, [])

  const handleSave = async (sectionTitle: string) => {
    if (sectionTitle === 'Foundation Profile') {
      const problem = addressError(settings)
      if (problem) {
        toast.error(problem)
        return
      }
    }
    try {
      setSaving(true)
      await api.settings.update(settings)
      toast.success(`${sectionTitle} saved successfully`)
    } catch (err: any) {
      toast.error(err.message || `Failed to save ${sectionTitle}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 w-full">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Foundation Configuration & Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Organisation details and the bank account used for collections.
        </p>
      </div>

      {/* Tab Navigation */}
      <Tabs defaultValue="profile" className="w-full">
        <div className="rounded-xl border border-slate-200 bg-white">
          <TabsList className={sectionTabListClass}>
            <TabsTrigger value="profile" className={sectionTabClass}>
              <Building2 className="mr-1.5 size-3.5" />
              Foundation Profile
            </TabsTrigger>
            <TabsTrigger value="payment" className={sectionTabClass}>
              <CreditCard className="mr-1.5 size-3.5" />
              Payment & Banking
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. Foundation Profile Tab */}
        <TabsContent value="profile" className="pt-3">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Legal Foundation Profile</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official registration particulars and address printed on receipts and legal disclosures
                </p>
              </div>
              <Button
                onClick={() => handleSave('Foundation Profile')}
                disabled={saving}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8"
              >
                <Save className="size-3.5 mr-1.5" />
                Save Profile
              </Button>
            </div>

            <div className="space-y-3 px-4 py-3">
              {!loaded ? <FieldStackSkeleton rows={6} /> : <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Foundation Legal Name *</Label>
                  <Input
                    value={settings.foundationName}
                    onChange={(e) => setSettings({ ...settings, foundationName: e.target.value })}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tagline / Mission</Label>
                  <Input
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Registration / CIN Number *</Label>
                  <Input
                    value={settings.registrationNumber}
                    onChange={(e) => setSettings({ ...settings, registrationNumber: e.target.value })}
                    className="mt-1 h-9 text-xs font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Official Contact Number *</Label>
                  <Input
                    value={settings.contactNumber}
                    onChange={(e) => setSettings({ ...settings, contactNumber: e.target.value })}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Official Support Email *</Label>
                  <Input
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <AddressFields
                value={settings}
                onChange={(next) => setSettings((prev) => ({ ...prev, ...next, address: next.addressLine1 }))}
              />

              <div>
                <Label className="text-xs font-semibold text-slate-700">Official Receipt Footer Note</Label>
                <Input
                  value={settings.receiptFooter}
                  onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                  className="mt-1 h-9 text-xs"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Displayed at the bottom of customer repayment slips and payment acknowledgments.
                </span>
              </div>
              </>}
            </div>
          </div>
        </TabsContent>

        {/* 2. Payment & Banking Tab */}
        <TabsContent value="payment" className="pt-3">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Payment & Bank Account Details</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Virtual payment address and banking settlement account for customer EMI collections
                </p>
              </div>
              <Button
                onClick={() => handleSave('Payment & Banking Details')}
                disabled={saving}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-8"
              >
                <Save className="size-3.5 mr-1.5" />
                Save Banking
              </Button>
            </div>

            <div className="space-y-3 px-4 py-3">
              {!loaded ? <FieldStackSkeleton rows={5} /> : <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Primary Foundation UPI ID *</Label>
                  <Input
                    value={settings.paymentGateways.upiId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentGateways: { ...settings.paymentGateways, upiId: e.target.value },
                      })
                    }
                    placeholder="e.g. etyon@icici"
                    className="mt-1 h-9 text-xs font-mono"
                  />
                  <span className="text-[11px] text-slate-400 mt-0.5 block">
                    Used to generate QR payment codes for online collections.
                  </span>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Merchant / Beneficiary Display Name *</Label>
                  <Input
                    value={settings.paymentGateways.merchantName}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentGateways: { ...settings.paymentGateways, merchantName: e.target.value },
                      })
                    }
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Bank Account Holder Name</Label>
                  <Input
                    value={settings.paymentGateways.accountName}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentGateways: { ...settings.paymentGateways, accountName: e.target.value },
                      })
                    }
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Bank Account Number</Label>
                  <Input
                    value={settings.paymentGateways.accountNumber}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentGateways: { ...settings.paymentGateways, accountNumber: e.target.value },
                      })
                    }
                    className="mt-1 h-9 text-xs font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Bank IFSC Code</Label>
                  <Input
                    value={settings.paymentGateways.ifsc}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentGateways: { ...settings.paymentGateways, ifsc: e.target.value.toUpperCase() },
                      })
                    }
                    className="mt-1 h-9 text-xs font-mono uppercase"
                  />
                </div>
              </div>
              </>}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default SettingsPage
