import React from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  useServerTable,
  BulkActionItem,
  PanelRowActions,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { CollectionRecord } from '@/types'
import { formatINR } from '@/lib/utils'
import { Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { downloadCsv } from '@/lib/csv'

export const OnlinePaymentsPage: React.FC = () => {
  const { branches } = useStore()
  const navigate = useNavigate()

  const {
    data: onlinePayments,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<CollectionRecord>({
    fetchFn: api.collections.getAll,
    extraParams: { paymentMode: 'UPI,BANK' },
  })

  const bulkActions: BulkActionItem<CollectionRecord>[] = [
    {
      id: 'bulk-export-online-payments',
      label: 'Export Selected Digital Payments',
      icon: Download,
      onSelect: (selected) => {
        downloadCsv(selected as unknown as Record<string, unknown>[], 'online_payments')
      },
    },
  ]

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
      header: 'UTR / Transaction Reference',
      accessorKey: 'utrNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded whitespace-nowrap">
          {row.utrNumber || 'NA'}
        </span>
      ),
    },
    {
      header: 'Amount Paid',
      accessorKey: 'amountReceived',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.amountReceived)}
        </span>
      ),
    },
    {
      header: 'Payment Channel',
      accessorKey: 'paymentMode',
      cell: (row) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 whitespace-nowrap">
          {row.paymentMode}
        </span>
      ),
    },
    {
      header: 'Date & Branch',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-medium text-slate-800">{row.collectionDate}</span>
          <span className="text-slate-500 block text-[11px]">{row.branchName}</span>
        </div>
      ),
    },
    {
      header: 'Verification',
      cell: (row) => <StatusBadge status={row.status || 'VERIFIED'} />,
    },
    {
      header: 'Open',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            extraActions={[
              { label: 'Open customer', onClick: () => navigate(`/customers/profile/${row.customerId}`) },
              { label: 'Open loan', onClick: () => navigate(`/loans/details/${row.loanCode}`) },
              { label: 'Collection history', onClick: () => navigate('/collections/history') },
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
      label: 'Channel',
      options: [
        { value: 'UPI', label: 'UPI QR' },
        { value: 'BANK', label: 'Direct Bank / IMPS' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Online payments"
        description="UPI and bank transfers"
        data={onlinePayments}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search by UTR, customer, loan code..."
        searchFields={['utrNumber', 'customerName', 'loanCode', 'collectionId', 'branchName']}
        exportFilename="online_payments_utr"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}
