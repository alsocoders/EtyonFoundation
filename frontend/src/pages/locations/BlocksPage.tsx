import React, { useEffect, useState } from 'react'
import {
  PanelDataTable,
  DataTableColumn,
  PanelFormDialog,
  PanelRowActions,
  ConfirmDialog,
} from '@/components/common'
import { useServerTable } from '@/components/common/useServerTable'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { locationFilters } from '@/lib/hierarchyFilters'
import { api } from '@/services/api'
import { toast } from 'sonner'

interface BlockRow {
  id: string
  blockId: string
  name: string
  stateId: string
  stateName: string
  districtId: string
  districtName: string
  pincode?: string
}

export const BlocksPage: React.FC = () => {
  const { data, pagination, loading, handleQueryChange, refetch } = useServerTable<BlockRow>({
    fetchFn: api.locations.getBlocks,
    transform: (row: any) => ({ ...row, id: row.blockId || row.id }),
  })
  const [states, setStates] = useState<{ value: string; label: string }[]>([])
  const [districts, setDistricts] = useState<{ value: string; label: string }[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BlockRow | null>(null)
  const [name, setName] = useState('')
  const [stateId, setStateId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [pincode, setPincode] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<BlockRow | null>(null)

  useEffect(() => {
    api.locations.getStates({ limit: 200 }).then((result) => {
      const items = result?.items || []
      setStates(items.map((state: any) => ({ value: state.stateId, label: state.name })))
    }).catch(() => setStates([]))
  }, [])

  useEffect(() => {
    if (!stateId) {
      setDistricts([])
      return
    }
    api.locations.getDistricts({ stateId, limit: 200 }).then((result) => {
      const items = result?.items || []
      setDistricts(items.map((district: any) => ({ value: district.districtId, label: district.name })))
    }).catch(() => setDistricts([]))
  }, [stateId])

  const filters = locationFilters({ block: false })

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!stateId || !districtId || name.trim().length < 2) {
      toast.error('State, district and block name are required')
      return
    }
    if (pincode && !/^\d{6}$/.test(pincode)) {
      toast.error('Pincode must be 6 digits')
      return
    }
    setSaving(true)
    try {
      const payload = { name: name.trim(), stateId, districtId, pincode }
      if (editing) await api.locations.updateBlock(editing.blockId, payload)
      else await api.locations.createBlock(payload)
      toast.success(editing ? 'Block updated' : 'Block added')
      setOpen(false)
      refetch()
    } catch (err: any) {
      toast.error(err.message || 'Could not save block')
    } finally {
      setSaving(false)
    }
  }

  const columns: DataTableColumn<BlockRow>[] = [
    { header: 'Block', cell: (row) => <span className="font-medium">{row.name}</span> },
    { header: 'District', cell: (row) => row.districtName },
    { header: 'State', cell: (row) => row.stateName },
    { header: 'Pincode', cell: (row) => row.pincode || '—' },
    {
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <PanelRowActions
          onEdit={() => {
            setEditing(row)
            setName(row.name)
            setStateId(row.stateId)
            setDistrictId(row.districtId)
            setPincode(row.pincode || '')
            setOpen(true)
          }}
          onDelete={() => {
            setPendingDelete(row)
            setConfirmOpen(true)
          }}
        />
      ),
    },
  ]

  return (
    <>
      <PanelDataTable
        title="Blocks"
        description="All blocks. Filter by state and district when needed."
        data={data}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search blocks"
        searchFields={['name', 'districtName', 'stateName', 'pincode']}
        onAdd={() => {
          setEditing(null)
          setName('')
          setStateId('')
          setDistrictId('')
          setPincode('')
          setOpen(true)
        }}
        addLabel="New block"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        emptyTitle="No blocks yet"
      />
      <PanelFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit block' : 'New block'}
        onSubmit={save}
        loading={saving}
        submitLabel="Save"
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>State *</Label>
            <ApnaSelect
              value={stateId}
              options={states}
              placeholder="Select state"
              searchable
              onChange={(next) => {
                setStateId(next || '')
                setDistrictId('')
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label>District *</Label>
            <ApnaSelect
              value={districtId}
              options={districts}
              placeholder={stateId ? 'Select district' : 'Select state first'}
              disabled={!stateId}
              searchable
              onChange={setDistrictId}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Block name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Danapur" />
          </div>
          <div className="space-y-1.5">
            <Label>Pincode</Label>
            <Input
              value={pincode}
              inputMode="numeric"
              maxLength={6}
              placeholder="Optional, fills when this block is chosen"
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
        </div>
      </PanelFormDialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${pendingDelete?.name || 'block'}?`}
        description="A block used by a customer, branch, or centre cannot be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!pendingDelete) return
          await api.locations.deleteBlock(pendingDelete.blockId)
          toast.success('Block deleted')
          refetch()
        }}
      />
    </>
  )
}
