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
import { StatusBadge } from '@/components/common/StatusBadge'
import { ReceiptModal } from '@/components/common/ReceiptModal'
import { CollectionRecord, Receipt } from '@/types'
import { formatINR } from '@/lib/utils'
import { Building2, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { downloadCsv } from '@/lib/csv'
import { hierarchyFilters, locationFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'

export const CollectionHistoryPage: React.FC = () => {
  const { receipts, branches } = useStore()
  const navigate = useNavigate()
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)

  const {
    data: collections,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<CollectionRecord>({
    fetchFn: api.collections.getAll,
  })

  const bulkActions: BulkActionItem<CollectionRecord>[] = [
    {
      id: 'bulk-export-collections',
      label: 'Export Selected Collections',
      icon: Download,
      onSelect: (selected) => {
        downloadCsv(selected as unknown as Record<string, unknown>[], 'collection_history')
      },
    },
  ]

  const handleViewReceipt = (col: CollectionRecord) => {
    const rcp = receipts.find((r) => r.receiptNumber === col.receiptNumber)
    setActiveReceipt(
      rcp || {
        id: col.receiptNumber || col.collectionId,
        receiptNumber: col.receiptNumber || col.collectionId,
        foundationName: 'Etyon Foundation',
        customerId: col.customerId,
        customerName: col.customerName,
        loanCode: col.loanCode,
        installmentNumber: col.installmentNumber,
        amount: col.amountReceived,
        paymentMode: col.paymentMode,
        utrNumber: col.utrNumber,
        collectionDate: col.collectionDate,
        collectedByName: col.collectedByName,
        branchName: col.branchName,
        remarks: col.remarks,
      }
    )
    setReceiptModalOpen(true)
  }

  const columns: DataTableColumn<CollectionRecord>[] = [
    {
      header: 'Collection ID',
      accessorKey: 'collectionId',
      cell: (row) => (
        <span className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap">
          {row.collectionId}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.customerName}</div>
          <div className="text-[11px] text-slate-500 font-mono whitespace-nowrap">{row.loanCode}</div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || '—'}
        </span>
      ),
    },
    {
      header: 'Installment',
      accessorKey: 'installmentNumber',
      cell: (row) => <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">#{row.installmentNumber}</span>,
    },
    {
      header: 'Received Amount',
      accessorKey: 'amountReceived',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.amountReceived)}
        </span>
      ),
    },
    {
      header: 'Payment Mode',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-semibold text-slate-800 uppercase">{row.paymentMode}</span>
          {row.utrNumber && (
            <span className="text-[10px] text-slate-500 font-mono block">
              UTR: {row.utrNumber}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Collected Date & By',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-medium text-slate-800">{row.collectionDate}</span>
          <span className="text-slate-500 block text-[11px]">{row.collectedByName}</span>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            onView={() => handleViewReceipt(row)}
            extraActions={[
              { label: 'Open customer', onClick: () => navigate(`/customers/profile/${row.customerId}`) },
              { label: 'Open loan', onClick: () => navigate(`/loans/details/${row.loanCode}`) },
              { label: 'View slip', onClick: () => handleViewReceipt(row) },
            ]}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches, { customer: true }),
    ...locationFilters(),
    fieldOfficerFilter(),
    {
      key: 'paymentMode',
      label: 'Payment Mode',
      options: [
        { value: 'CASH', label: 'Cash' },
        { value: 'UPI', label: 'UPI / QR Code' },
        { value: 'BANK', label: 'Direct Bank Transfer' },
      ],
    },
    {
      key: 'status',
      label: 'Collection Status',
      options: [
        { value: 'PARTIAL', label: 'Partial' },
        { value: 'VERIFIED', label: 'Verified' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Collection History"
        description="Past collections and receipts"
        data={collections}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search collections by customer, loan, UTR or receipt..."
        searchFields={['customerName', 'loanCode', 'collectionId', 'utrNumber', 'receiptNumber', 'collectedByName', 'branchName']}
        exportFilename="collection_history_ledger"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      <ReceiptModal
        receipt={activeReceipt}
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
      />
    </div>
  )
}
