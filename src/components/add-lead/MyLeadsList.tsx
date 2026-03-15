"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconRefresh } from "@tabler/icons-react"
import { fetchMyLeads } from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { LeadManage } from "@/services/leadsService"

type MyLeadsListProps = {
  // No props needed - key prop will trigger remount
}

export function MyLeadsList({}: MyLeadsListProps) {
  const [leads, setLeads] = React.useState<LeadManage[]>([])
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [loading, setLoading] = React.useState(true)
  const loadingRef = React.useRef(false)

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  const loadData = React.useCallback(async () => {
    // Prevent multiple simultaneous calls
    if (loadingRef.current) {
      return
    }

    try {
      loadingRef.current = true
      setLoading(true)
      const [leadsRes, usersRes] = await Promise.all([
        fetchMyLeads(token, tokenType),
        fetchUsers({ page: 1, limit: 1000 }, token, tokenType),
      ])
      setLeads(leadsRes.data ?? [])
      setUsers(usersRes.users ?? [])
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load leads."
      toast.error(message)
    } finally {
      setLoading(false)
      loadingRef.current = false
    }
  }, [token, tokenType])

  React.useEffect(() => {
    void loadData()
    // Cleanup: reset loading ref if component unmounts
    return () => {
      loadingRef.current = false
    }
  }, [loadData])

  const getUserName = (userId: string | null): string => {
    if (!userId) return "Not Assigned"
    const user = users.find((u) => u.id === userId)
    return user ? user.full_name || user.user_name : "Unknown User"
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>My Leads</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
              disabled={loading}
            >
              <IconRefresh className="mr-2 size-4" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No leads found. Create a new lead to get started.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-black/80 text-white">
                    <TableHead className="text-white">Sr.No</TableHead>
                    <TableHead className="text-white">Lead ID</TableHead>
                    <TableHead className="text-white">Student Name</TableHead>
                    <TableHead className="text-white">Parent Name</TableHead>
                    <TableHead className="text-white">Email</TableHead>
                    <TableHead className="text-white">Phone</TableHead>
                    <TableHead className="text-white">Grade</TableHead>
                    <TableHead className="text-white">Country</TableHead>
                    <TableHead className="text-white">Created by</TableHead>
                    <TableHead className="text-white">Created at</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead, index) => (
                    <TableRow key={lead._id}>
                      <TableCell className="font-medium py-2">{index + 1}</TableCell>
                      <TableCell className="font-medium py-2">{lead.leadId}</TableCell>
                      <TableCell>{lead.student_name}</TableCell>
                      <TableCell>{lead.parent_name}</TableCell>
                      <TableCell>{lead.email}</TableCell>
                      <TableCell>{lead.phone}</TableCell>
                      <TableCell>{lead.grade || "-"}</TableCell>
                      <TableCell>{lead.country}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{lead.created_by_name}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default">
                          {lead.created_at
                            ? new Date(lead.created_at).toLocaleString()
                            : "-"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
};