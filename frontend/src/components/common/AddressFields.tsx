import React, { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { api } from '@/services/api'

export interface AddressValue {
  stateId: string
  stateName: string
  districtId: string
  districtName: string
  blockId: string
  blockName: string
  addressLine1: string
  addressLine2: string
  pincode: string
}

export function addressFrom(row: any): AddressValue {
  return {
    stateId: row?.stateId || '',
    stateName: row?.stateName || row?.state || '',
    districtId: row?.districtId || '',
    districtName: row?.districtName || row?.district || '',
    blockId: row?.blockId || '',
    blockName: row?.blockName || '',
    addressLine1: row?.addressLine1 || row?.address || '',
    addressLine2: row?.addressLine2 || '',
    pincode: row?.pincode || '',
  }
}

export function addressError(value: AddressValue) {
  if (!value.stateId) return 'Select a state'
  if (!value.districtId) return 'Select a district'
  if (!value.blockId) return 'Select a block'
  if (value.addressLine1.trim().length < 3) return 'Address line 1 is required'
  if (!/^\d{6}$/.test(value.pincode)) return 'Pincode must be 6 digits'
  return ''
}

export const emptyAddress = (): AddressValue => ({
  stateId: '',
  stateName: '',
  districtId: '',
  districtName: '',
  blockId: '',
  blockName: '',
  addressLine1: '',
  addressLine2: '',
  pincode: '',
})

function rowsOf(result: any) {
  if (Array.isArray(result)) return result
  return result?.items || []
}

export function AddressFields({
  value,
  onChange,
}: {
  value: AddressValue
  onChange: (next: AddressValue) => void
}) {
  const [states, setStates] = useState<{ value: string; label: string }[]>([])
  const [districts, setDistricts] = useState<{ value: string; label: string; stateId?: string }[]>([])
  const [blocks, setBlocks] = useState<{ value: string; label: string; pincode?: string }[]>([])

  useEffect(() => {
    api.locations.getStates({ limit: 200 }).then((result) => {
      setStates(rowsOf(result).map((state: any) => ({ value: state.stateId, label: state.name })))
    }).catch(() => setStates([]))
  }, [])

  useEffect(() => {
    if (!value.stateId) {
      setDistricts([])
      return
    }
    api.locations.getDistricts({ stateId: value.stateId, limit: 200 }).then((result) => {
      setDistricts(rowsOf(result).map((district: any) => ({ value: district.districtId, label: district.name })))
    }).catch(() => setDistricts([]))
  }, [value.stateId])

  useEffect(() => {
    if (!value.districtId) {
      setBlocks([])
      return
    }
    api.locations.getBlocks({ districtId: value.districtId, limit: 200 }).then((result) => {
      setBlocks(
        rowsOf(result).map((block: any) => ({
          value: block.blockId,
          label: block.name,
          pincode: block.pincode || '',
        }))
      )
    }).catch(() => setBlocks([]))
  }, [value.districtId])

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">State *</Label>
        <ApnaSelect
          value={value.stateId}
          options={states}
          placeholder="Select state"
          searchable
          onChange={(next) => {
            const state = states.find((item) => item.value === next)
            onChange({
              ...value,
              stateId: next || '',
              stateName: state?.label || '',
              districtId: '',
              districtName: '',
              blockId: '',
              blockName: '',
            })
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">District *</Label>
        <ApnaSelect
          value={value.districtId}
          options={districts}
          placeholder={value.stateId ? 'Select district' : 'Select state first'}
          disabled={!value.stateId}
          searchable
          onChange={(next) => {
            const district = districts.find((item) => item.value === next)
            onChange({
              ...value,
              districtId: next || '',
              districtName: district?.label || '',
              blockId: '',
              blockName: '',
            })
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Block *</Label>
        <ApnaSelect
          value={value.blockId}
          options={blocks}
          placeholder={value.districtId ? 'Select block' : 'Select district first'}
          disabled={!value.districtId}
          searchable
          onChange={(next) => {
            const block = blocks.find((item) => item.value === next)
            onChange({
              ...value,
              blockId: next || '',
              blockName: block?.label || '',
              pincode: block?.pincode || value.pincode,
            })
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Pincode *</Label>
        <Input
          value={value.pincode}
          inputMode="numeric"
          maxLength={6}
          placeholder="6 digit pincode"
          onChange={(e) => onChange({ ...value, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs font-semibold">Address line 1 *</Label>
        <Input
          value={value.addressLine1}
          placeholder="House, street, village"
          onChange={(e) => onChange({ ...value, addressLine1: e.target.value })}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs font-semibold">Address line 2</Label>
        <Input
          value={value.addressLine2}
          placeholder="Landmark, post office"
          onChange={(e) => onChange({ ...value, addressLine2: e.target.value })}
        />
      </div>
    </div>
  )
}

export function formatSavedAddress(row: Partial<AddressValue> & { address?: string }) {
  const parts = [row.addressLine1 || row.address, row.addressLine2, row.blockName, row.districtName, row.stateName, row.pincode]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
  return parts.join(', ')
}
