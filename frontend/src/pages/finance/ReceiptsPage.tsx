import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { ReceiptModal } from '@/components/common/ReceiptModal'
import { Receipt } from '@/types'
import { formatINR } from '@/lib/utils'
import { Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { downloadCsv } from '@/lib/csv'

export const ReceiptsPage: React.FC = () => {
  const { branches } = useStore()
  const navigate = useNavigate()
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const {
    data: receipts,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<Receipt>({
    fetchFn: api.collections.getReceipts,
  })

  const bulkActions: BulkActionItem<Receipt>[] = [
    {
      id: 'bulk-export-receipts',
      label: 'Export Selected Receipts',
      icon: Download,
      onSelect: (selected) => {
        downloadCsv(selected as unknown as Record<string, unknown>[], 'receipts')
      },
    },
  ]

  const handleOpenReceipt = (rcp: Receipt) => {
    setSelectedReceipt(rcp)
    setModalOpen(true)
  }

  const columns: DataTableColumn<Receipt>[] = [
    {
      header: 'Receipt Number',
      accessorKey: 'receiptNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap">
          {row.receiptNumber}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.customerName}</div>
          <div className="text-[11px] text-slate-500 font-mono whitespace-nowrap">{row.customerId}</div>
        </div>
      ),
    },
    {
      header: 'Loan Account',
      accessorKey: 'loanCode',
      cell: (row) => (
        <span className="font-mono font-semibold text-slate-800 text-xs whitespace-nowrap">
          {row.loanCode}
        </span>
      ),
    },
    {
      header: 'Amount Paid',
      accessorKey: 'amount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.amount)}
        </span>
      ),
    },
    {
      header: 'Payment Mode',
      accessorKey: 'paymentMode',
      cell: (row) => (
        <span className="text-xs font-semibold uppercase text-slate-700 whitespace-nowrap">
          {row.paymentMode} {row.utrNumber ? `(${row.utrNumber})` : ''}
        </span>
      ),
    },
    {
      header: 'Date & Collector',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="text-slate-800 font-medium">{row.collectionDate}</div>
          <div className="text-[11px] text-slate-500">{row.collectedByName}</div>
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            onView={() => handleOpenReceipt(row)}
            extraActions={[
              { label: 'Open customer', onClick: () => navigate(`/customers/profile/${row.customerId}`) },
              { label: 'Open loan', onClick: () => navigate(`/loans/details/${row.loanCode}`) },
            ]}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchName',
      label: 'Branch',
      options: branches.map((b) => ({ value: b.name, label: b.name })),
    },
    {
      key: 'paymentMode',
      label: 'Payment Mode',
      options: [
        { value: 'CASH', label: 'Cash' },
        { value: 'UPI', label: 'UPI / QR' },
        { value: 'BANK', label: 'Bank Transfer' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Receipts"
        description="Collection slips"
        data={receipts}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search receipts by receipt number, customer, loan..."
        searchFields={['receiptNumber', 'customerName', 'customerId', 'loanCode', 'utrNumber', 'branchName']}
        exportFilename="official_receipts_register"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      <ReceiptModal
        receipt={selectedReceipt}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  )
}
