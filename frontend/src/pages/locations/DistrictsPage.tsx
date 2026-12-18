import React, { useEffect, useState } from 'react'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  PanelRowActions,
  ConfirmDialog,
} from '@/components/common'
import { useServerTable } from '@/components/common/useServerTable'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/services/api'
import { toast } from 'sonner'

interface DistrictRow {
  id: string
  districtId: string
  name: string
  stateId: string
  stateName: string
}

export const DistrictsPage: React.FC = () => {
  const { data, pagination, loading, handleQueryChange, refetch } = useServerTable<DistrictRow>({
    fetchFn: api.locations.getDistricts,
    transform: (row: any) => ({ ...row, id: row.districtId || row.id }),
  })
  const [states, setStates] = useState<{ value: string; label: string }[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DistrictRow | null>(null)
  const [name, setName] = useState('')
  const [stateId, setStateId] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<DistrictRow | null>(null)

  useEffect(() => {
    api.locations.getStates({ limit: 200 }).then((result) => {
      const items = result?.items || result || []
      setStates(items.map((state: any) => ({ value: state.stateId, label: state.name })))
    }).catch(() => setStates([]))
  }, [])

  const filters: DataTableFilterConfig[] = [
    {
      key: 'stateId',
      label: 'State',
      placeholder: 'Select state first',
      loadOptions: async () => {
        const result = await api.locations.getStates({ limit: 200 })
        const items = result?.items || []
        return items.map((state: any) => ({ value: state.stateId, label: state.name }))
      },
    },
  ]

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!stateId || name.trim().length < 2) {
      toast.error('State and district name are required')
      return
    }
    setSaving(true)
    try {
      if (editing) await api.locations.updateDistrict(editing.districtId, { name: name.trim(), stateId })
      else await api.locations.createDistrict({ name: name.trim(), stateId })
      toast.success(editing ? 'District updated' : 'District added')
      setOpen(false)
      refetch()
    } catch (err: any) {
      toast.error(err.message || 'Could not save district')
    } finally {
      setSaving(false)
    }
  }

  const columns: DataTableColumn<DistrictRow>[] = [
    { header: 'District', cell: (row) => <span className="font-medium">{row.name}</span> },
    { header: 'State', cell: (row) => row.stateName },
    { header: 'Code', cell: (row) => <span className="font-mono text-xs text-slate-500">{row.districtId}</span> },
    {
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <PanelRowActions
          onEdit={() => {
            setEditing(row)
            setName(row.name)
            setStateId(row.stateId)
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
        title="Districts"
        description="All districts. Filter by state when needed."
        data={data}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search districts"
        searchFields={['name', 'stateName', 'districtId']}
        onAdd={() => {
          setEditing(null)
          setName('')
          setStateId('')
          setOpen(true)
        }}
        addLabel="New district"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        emptyTitle="No districts yet"
      />
      <PanelFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit district' : 'New district'}
        onSubmit={save}
        loading={saving}
        submitLabel="Save"
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>State *</Label>
            <ApnaSelect value={stateId} options={states} placeholder="Select state" searchable onChange={setStateId} />
          </div>
          <div className="space-y-1.5">
            <Label>District name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Patna" />
          </div>
        </div>
      </PanelFormDialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${pendingDelete?.name || 'district'}?`}
        description="A district that still has blocks cannot be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!pendingDelete) return
          await api.locations.deleteDistrict(pendingDelete.districtId)
          toast.success('District deleted')
          refetch()
        }}
      />
    </>
  )
}
