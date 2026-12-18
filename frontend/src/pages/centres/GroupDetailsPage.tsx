import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import { ArrowLeft, Building2, Calendar, UserCheck, Users } from 'lucide-react'
import type { Customer, Group } from '@/types'
import { ListRowsSkeleton } from '@/components/common/PageSkeletons'

function shown(value?: string | number | null) {
  if (value === undefined || value === null || String(value).trim() === '') return 'Not set'
  return String(value)
}

export const GroupDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<Customer[]>([])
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
      api.groups.getById(id),
      api.customers.getAll({ groupId: id, limit: 200 }),
    ])
      .then(([groupRes, membersRes]) => {
        if (cancelled) return
        if (!groupRes) {
          setMissing(true)
          return
        }
        setGroup({
          ...groupRes,
          id: groupRes.groupId || groupRes.id,
        })
        const items = Array.isArray(membersRes) ? membersRes : membersRes?.items || []
        setMembers(items)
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

  if (missing || !group) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Group Not Found</h3>
        <p className="text-xs text-slate-500">This group is not in the registry or you do not have access.</p>
        <Button onClick={() => navigate('/groups')}>Back to Groups</Button>
      </div>
    )
  }

  const leader =
    members.find((m) => m.customerId === group.groupLeaderId || m.id === group.groupLeaderId) || null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs -ml-2" onClick={() => navigate('/groups')}>
            <ArrowLeft className="size-3.5 mr-1" />
            Groups
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{group.name}</h1>
            <StatusBadge status={group.status} />
          </div>
          <p className="text-xs text-slate-500 font-mono">{group.groupId}</p>
        </div>
        <div className="flex gap-2">
          {group.centreId && (
            <Button variant="outline" size="sm" className="text-xs" asChild>
              <Link to={`/centres/${group.centreId}`}>Open centre</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <UserCheck className="size-3 text-emerald-600" /> Group leader
            </div>
            <div className="text-sm font-bold text-slate-900">{shown(group.groupLeaderName)}</div>
            {leader && (
              <Link className="text-[11px] text-blue-600 hover:underline" to={`/customers/profile/${leader.customerId}`}>
                View leader profile
              </Link>
            )}
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Users className="size-3" /> Members
            </div>
            <div className="text-sm font-bold text-slate-900">{members.length || group.membersCount || 0}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Building2 className="size-3" /> Centre / Branch
            </div>
            <div className="text-sm font-bold text-slate-900">{shown(group.centreName)}</div>
            <div className="text-[11px] text-slate-500">{shown(group.branchName)}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Calendar className="size-3" /> Collection
            </div>
            <div className="text-sm font-bold text-slate-900">Every {shown(group.collectionDay)}</div>
            <div className="text-[11px] text-slate-500">FO: {shown(group.fieldOfficerName)}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="members">
        <TabsList className={sectionTabListClass}>
          <TabsTrigger value="members" className={sectionTabClass}>
            Members ({members.length})
          </TabsTrigger>
          <TabsTrigger value="overview" className={sectionTabClass}>
            Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="py-3 px-4 border-b border-slate-100">
              <CardTitle className="text-sm font-bold">Group members</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {members.length === 0 ? (
                <p className="px-4 py-6 text-sm text-slate-500">
                  No members yet. Assign this group when onboarding customers.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {members.map((m) => {
                    const isLeader = m.customerId === group.groupLeaderId || m.id === group.groupLeaderId
                    return (
                      <li key={m.customerId || m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 truncate">{m.fullName}</span>
                            {isLeader && (
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Leader
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {m.customerId} · {m.mobileNumber || 'No mobile'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={m.kycStatus || m.status} />
                          <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                            <Link to={`/customers/profile/${m.customerId}`}>Open</Link>
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overview" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Formation date</div>
                <div className="font-semibold text-slate-900 mt-0.5">{shown(group.formationDate)}</div>
              </div>
              <div>
                <div className="text-slate-500">Field officer</div>
                <div className="font-semibold text-slate-900 mt-0.5">{shown(group.fieldOfficerName)}</div>
              </div>
              <div>
                <div className="text-slate-500">Centre ID</div>
                <div className="font-semibold text-slate-900 mt-0.5 font-mono">{shown(group.centreId)}</div>
              </div>
              <div>
                <div className="text-slate-500">Branch ID</div>
                <div className="font-semibold text-slate-900 mt-0.5 font-mono">{shown(group.branchId)}</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default GroupDetailsPage
