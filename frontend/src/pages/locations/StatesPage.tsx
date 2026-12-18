import React, { useState } from 'react'
import {
  PanelDataTable,
  DataTableColumn,
  PanelFormDialog,
  PanelRowActions,
  ConfirmDialog,
} from '@/components/common'
import { useServerTable } from '@/components/common/useServerTable'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/services/api'
import { toast } from 'sonner'

interface StateRow {
  id: string
  stateId: string
  name: string
}

export const StatesPage: React.FC = () => {
  const { data, pagination, loading, handleQueryChange, refetch } = useServerTable<StateRow>({
    fetchFn: api.locations.getStates,
    transform: (row: any) => ({ ...row, id: row.stateId || row.id }),
  })
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<StateRow | null>(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<StateRow | null>(null)

  const openCreate = () => {
    setEditing(null)
    setName('')
    setOpen(true)
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (name.trim().length < 2) {
      toast.error('State name is required')
      return
    }
    setSaving(true)
    try {
      if (editing) await api.locations.updateState(editing.stateId, { name: name.trim() })
      else await api.locations.createState({ name: name.trim() })
      toast.success(editing ? 'State updated' : 'State added')
      setOpen(false)
      refetch()
    } catch (err: any) {
      toast.error(err.message || 'Could not save state')
    } finally {
      setSaving(false)
    }
  }

  const columns: DataTableColumn<StateRow>[] = [
    { header: 'State', cell: (row) => <span className="font-medium">{row.name}</span> },
    { header: 'Code', cell: (row) => <span className="font-mono text-xs text-slate-500">{row.stateId}</span> },
    {
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <PanelRowActions
          onEdit={() => {
            setEditing(row)
            setName(row.name)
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
        title="States"
        description="Indian states used on every address"
        data={data}
        columns={columns}
        searchPlaceholder="Search states"
        searchFields={['name', 'stateId']}
        onAdd={openCreate}
        addLabel="New state"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        emptyTitle="No states yet"
      />
      <PanelFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit state' : 'New state'}
        description="India only. Add the state name."
        onSubmit={save}
        loading={saving}
        submitLabel="Save"
      >
        <div className="space-y-1.5">
          <Label>State name *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Bihar" />
        </div>
      </PanelFormDialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${pendingDelete?.name || 'state'}?`}
        description="A state that still has districts cannot be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!pendingDelete) return
          await api.locations.deleteState(pendingDelete.stateId)
          toast.success('State deleted')
          refetch()
        }}
      />
    </>
  )
}
