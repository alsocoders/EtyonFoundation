import { api } from '@/services/api'
import type { DataTableFilterConfig } from '@/components/common/PanelDataTable'

function rowsOf(result: any) {
  if (Array.isArray(result)) return result
  return result?.items || []
}

export function hierarchyFilters(
  branches: { id?: string; branchId?: string; name: string }[],
  options?: { customer?: boolean }
): DataTableFilterConfig[] {
  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchId',
      label: 'Branch',
      options: branches
        .map((branch) => ({
          value: branch.branchId || branch.id || '',
          label: branch.name,
        }))
        .filter((branch) => branch.value),
    },
    {
      key: 'centreId',
      label: 'Centre',
      dependsOn: 'branchId',
      placeholder: 'Select branch first',
      loadOptions: async (branchId) => {
        const result = await api.centres.getAll({ branchId, limit: 200 })
        return rowsOf(result).map((centre: any) => ({
          value: centre.centreId || centre.id,
          label: centre.name,
        }))
      },
    },
    {
      key: 'groupId',
      label: 'Group',
      dependsOn: 'centreId',
      placeholder: 'Select centre first',
      loadOptions: async (centreId) => {
        const result = await api.groups.getAll({ centreId, limit: 200 })
        return rowsOf(result).map((group: any) => ({
          value: group.groupId || group.id,
          label: group.name,
        }))
      },
    },
  ]

  if (options?.customer) {
    filters.push({
      key: 'customerId',
      label: 'Customer',
      dependsOn: 'groupId',
      placeholder: 'Select group first',
      loadOptions: async (groupId) => {
        const result = await api.customers.getAll({ groupId, limit: 200 })
        return rowsOf(result).map((customer: any) => ({
          value: customer.customerId || customer.id,
          label: customer.fullName,
        }))
      },
    })
  }

  return filters
}

export function fieldOfficerFilter(options?: { dependsOnBranch?: boolean }): DataTableFilterConfig {
  const dependsOnBranch = options?.dependsOnBranch !== false
  return {
    key: 'fieldOfficerId',
    label: 'Field Officer',
    ...(dependsOnBranch
      ? { dependsOn: 'branchId', placeholder: 'Select branch first' }
      : {}),
    loadOptions: async (branchId) => {
      const params: Record<string, any> = { role: 'FIELD_OFFICER', status: 'ACTIVE', limit: 200 }
      if (branchId && branchId !== 'all' && branchId !== 'ALL') params.branchId = branchId
      const result = await api.users.getAll(params)
      return rowsOf(result).map((user: any) => ({
        value: user.employeeId || user.id,
        label: user.name,
      }))
    },
  }
}

export function locationFilters(options?: { block?: boolean }): DataTableFilterConfig[] {
  const filters: DataTableFilterConfig[] = [
    {
      key: 'stateId',
      label: 'State',
      loadOptions: async () => {
        const result = await api.locations.getStates({ limit: 200 })
        return rowsOf(result).map((state: any) => ({
          value: state.stateId || state.id,
          label: state.name,
        }))
      },
    },
    {
      key: 'districtId',
      label: 'District',
      dependsOn: 'stateId',
      placeholder: 'Select state first',
      loadOptions: async (stateId) => {
        const result = await api.locations.getDistricts({ stateId, limit: 200 })
        return rowsOf(result).map((district: any) => ({
          value: district.districtId || district.id,
          label: district.name,
        }))
      },
    },
  ]

  if (options?.block !== false) {
    filters.push({
      key: 'blockId',
      label: 'Block',
      dependsOn: 'districtId',
      placeholder: 'Select district first',
      loadOptions: async (districtId) => {
        const result = await api.locations.getBlocks({ districtId, limit: 200 })
        return rowsOf(result).map((block: any) => ({
          value: block.blockId || block.id,
          label: block.name,
        }))
      },
    })
  }

  return filters
}
