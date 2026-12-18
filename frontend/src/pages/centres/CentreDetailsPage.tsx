import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import { ArrowLeft, Building2, Calendar, MapPin, Users } from 'lucide-react'
import type { Centre, Group } from '@/types'
import { ListRowsSkeleton } from '@/components/common/PageSkeletons'

function shown(value?: string | number | null) {
  if (value === undefined || value === null || String(value).trim() === '') return 'Not set'
  return String(value)
}

export const CentreDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [centre, setCentre] = useState<Centre | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [memberTotal, setMemberTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    if (!id || id === 'undefined') {
      setMissing(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setMissing(false)

    Promise.all([
      api.centres.getById(id),
      api.groups.getAll({ centreId: id, limit: 200 }),
      api.customers.getAll({ centreId: id, limit: 1 }),
    ])
      .then(([centreRes, groupsRes, customersRes]) => {
        if (cancelled) return
        if (!centreRes) {
          setMissing(true)
          return
        }
        setCentre({
          ...centreRes,
          id: centreRes.centreId || centreRes.id,
        })
        const groupItems = Array.isArray(groupsRes) ? groupsRes : groupsRes?.items || []
        setGroups(groupItems)
        const total =
          customersRes?.pagination?.total ??
          (Array.isArray(customersRes) ? customersRes.length : customersRes?.items?.length || 0)
        setMemberTotal(Number(total) || 0)
      })
      .catch(() => {
        if (!cancelled) setMissing(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="space-y-4 p-1">
        <ListRowsSkeleton rows={6} />
      </div>
    )
  }

  if (missing || !centre) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Centre Not Found</h3>
        <p className="text-xs text-slate-500">This centre is not in the registry or you do not have access.</p>
        <Button onClick={() => navigate('/centres')}>Back to Centres</Button>
      </div>
    )
  }

  const address = [
    centre.addressLine1 || centre.address,
    centre.addressLine2,
    centre.blockName,
    centre.districtName,
    centre.stateName,
    centre.pincode,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs -ml-2" onClick={() => navigate('/centres')}>
            <ArrowLeft className="size-3.5 mr-1" />
            Centres
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{centre.name}</h1>
            <StatusBadge status={centre.status} />
          </div>
          <p className="text-xs text-slate-500 font-mono">{centre.centreId}</p>
        </div>
        <Button variant="outline" size="sm" className="text-xs" asChild>
          <Link to={`/groups?centreId=${centre.centreId}`}>View groups list</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Users className="size-3" /> Groups
            </div>
            <div className="text-sm font-bold text-slate-900">{groups.length || centre.totalGroups || 0}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Users className="size-3" /> Members
            </div>
            <div className="text-sm font-bold text-slate-900">{memberTotal || centre.totalMembers || 0}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Building2 className="size-3" /> Branch
            </div>
            <div className="text-sm font-bold text-slate-900">{shown(centre.branchName)}</div>
            <div className="text-[11px] text-slate-500">FO: {shown(centre.fieldOfficerName)}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Calendar className="size-3" /> Schedule
            </div>
            <div className="text-sm font-bold text-slate-900">Every {shown(centre.collectionDay)}</div>
            <div className="text-[11px] text-slate-500">
              {(centre.collectionFrequency || '').replace('_', ' ') || 'Weekly'}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="groups">
        <TabsList className={sectionTabListClass}>
          <TabsTrigger value="groups" className={sectionTabClass}>
            Groups ({groups.length})
          </TabsTrigger>
          <TabsTrigger value="overview" className={sectionTabClass}>
            Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="groups" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="py-3 px-4 border-b border-slate-100">
              <CardTitle className="text-sm font-bold">Groups in this centre</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {groups.length === 0 ? (
                <p className="px-4 py-6 text-sm text-slate-500">No groups under this centre yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {groups.map((g) => (
                    <li key={g.groupId || g.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{g.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {g.groupId} · Leader: {g.groupLeaderName || 'Not set'} · {g.membersCount || 0} members
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={g.status} />
                        <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                          <Link to={`/groups/${g.groupId || g.id}`}>Open</Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overview" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-slate-500">Field officer</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{shown(centre.fieldOfficerName)}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{shown(centre.fieldOfficerId)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Branch ID</div>
                  <div className="font-semibold text-slate-900 mt-0.5 font-mono">{shown(centre.branchId)}</div>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                <div className="text-slate-500 flex items-center gap-1 mb-1">
                  <MapPin className="size-3" /> Address
                </div>
                <p className="text-slate-800">{address || 'Address not listed'}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default CentreDetailsPage
