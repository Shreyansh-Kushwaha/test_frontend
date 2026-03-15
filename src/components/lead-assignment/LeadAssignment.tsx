"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconUserPlus, IconSearch, IconFilter } from "@tabler/icons-react"

import { fetchLeadManagement, LeadManage, assignLeadsBulk } from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationLink,
} from "@/components/ui/pagination"

export default function LeadAssignment() {
  type AssignedFilter = "ALL" | "ASSIGNED" | "UNASSIGNED"
  type LeadAgeFilter = "ALL" | "NEW" | "OLD"

  const [loading, setLoading] = React.useState(true)
  const [leads, setLeads] = React.useState<LeadManage[]>([])
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [selectedLeads, setSelectedLeads] = React.useState<Set<string>>(new Set())

  // Draft (UI) values
  const [searchInput, setSearchInput] = React.useState("")
  const [assignedFilterInput, setAssignedFilterInput] = React.useState<AssignedFilter>("ALL")
  const [teacherInput, setTeacherInput] = React.useState<string>("")
  const [leadAgeInput, setLeadAgeInput] = React.useState<LeadAgeFilter>("ALL")

  // Applied values (used for fetching/filtering)
  const [searchText, setSearchText] = React.useState("")
  const [assignedFilter, setAssignedFilter] = React.useState<AssignedFilter>("ALL")
  const [teacherId, setTeacherId] = React.useState<string>("")
  const [leadAge, setLeadAge] = React.useState<LeadAgeFilter>("ALL")
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(25)
  const [totalPages, setTotalPages] = React.useState(1)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  const [totalLeads, setTotalLeads] = React.useState(0)
  const [assignedCount, setAssignedCount] = React.useState(0)
  const [unassignedCount, setUnassignedCount] = React.useState(0)

  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [selectedUserId, setSelectedUserId] = React.useState<string>("")
  const [isAssigning, setIsAssigning] = React.useState(false)

  // Performance Cache for Client-Side Filtering
  const [clientMasterLeads, setClientMasterLeads] = React.useState<LeadManage[] | null>(null)
  const lastFilters = React.useRef({ searchText: '', assignedFilter: 'ALL', teacherId: '', leadAge: 'ALL' })

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  const applyFilters = React.useCallback(() => {
    setPage(1)
    setSearchText(searchInput.trim())
    setAssignedFilter(assignedFilterInput)
    setTeacherId(teacherInput)
    setLeadAge(leadAgeInput)
  }, [searchInput, assignedFilterInput, teacherInput, leadAgeInput])

  const resetFilters = React.useCallback(() => {
    setSearchInput("")
    setAssignedFilterInput("ALL")
    setTeacherInput("")
    setLeadAgeInput("ALL")

    setSearchText("")
    setAssignedFilter("ALL")
    setTeacherId("")
    setLeadAge("ALL")
    setPage(1)
  }, [])

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)

      // Only fall back to client processing if the backend strictly can't handle it
      const needsClientFiltering = assignedFilter === "ASSIGNED" || assignedFilter === "UNASSIGNED" || leadAge === "NEW" || leadAge === "OLD"

      const filtersChanged = 
        searchText !== lastFilters.current.searchText ||
        assignedFilter !== lastFilters.current.assignedFilter ||
        teacherId !== lastFilters.current.teacherId ||
        leadAge !== lastFilters.current.leadAge;

      lastFilters.current = { searchText, assignedFilter, teacherId, leadAge }

      if (needsClientFiltering) {
        let dataToSlice = clientMasterLeads;

        // Only do the heavy 10k fetch if filters actually changed. If just changing page, skip!
        if (filtersChanged || !dataToSlice) {
          const res = await fetchLeadManagement(token, tokenType, {
            page: 1,
            limit: 10000,
            search: searchText || undefined,
            assigned_to: teacherId || undefined // Let server handle teacher filtering!
          })

          let data = res.data ?? []

          // Apply client-only edge cases
          if (assignedFilter === "ASSIGNED") data = data.filter((l) => l.assigned_to !== null)
          if (assignedFilter === "UNASSIGNED") data = data.filter((l) => l.assigned_to === null)
          if (leadAge === "NEW") data = data.filter((l) => l.crm_stage === "New Lead")
          if (leadAge === "OLD") data = data.filter((l) => l.crm_stage !== "New Lead")

          dataToSlice = data;
          setClientMasterLeads(data)

          // Update stats from local array
          setTotalLeads(data.length)
          setAssignedCount(data.filter((l) => l.assigned_to !== null).length)
          setUnassignedCount(data.filter((l) => l.assigned_to === null).length)
        }

        const total = dataToSlice.length
        const totalPagesLocal = Math.max(1, Math.ceil(total / limit))
        const safePage = Math.min(page, totalPagesLocal)

        if (safePage !== page) setPage(safePage)

        const start = (safePage - 1) * limit
        setLeads(dataToSlice.slice(start, start + limit))
        setTotalPages(totalPagesLocal)
        setHasPrev(safePage > 1)
        setHasNext(safePage < totalPagesLocal)

      } else {
        // Pure Server-Side Mode (Blazing Fast)
        setClientMasterLeads(null) // Free up RAM

        const res = await fetchLeadManagement(token, tokenType, {
          page,
          limit,
          search: searchText || undefined,
          assigned_to: teacherId || undefined // Offload to DB
        })

        setLeads(res.data ?? [])

        const p = res.pagination
        setTotalPages(p?.total_pages || 1)
        setHasNext(!!p?.has_next)
        setHasPrev(!!p?.has_prev)

        // Use the backend's optimized $facet statistics instead of downloading 10,000 records
        if (res.statistics) {
          setTotalLeads(res.statistics.total_leads)
          setAssignedCount(res.statistics.total_assigned)
          setUnassignedCount(res.statistics.total_unassigned)
        } else {
          setTotalLeads(p?.total || 0)
        }
      }

    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load leads.")
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, searchText, assignedFilter, teacherId, leadAge, clientMasterLeads])

  React.useEffect(() => {
    setPage(1)
  }, [limit])

  React.useEffect(() => {
    const loadUsers = async () => {
      if (users.length === 0) {
        try {
          const usersRes = await fetchUsers({ page: 1, limit: 1000 }, token, tokenType)
          setUsers(usersRes.users ?? [])
        } catch (err) {
          console.error("Failed to load users:", err)
        }
      }
    }
    void loadUsers()
  }, [token, tokenType, users.length])

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  const handleSelectLead = (leadId: string, checked: boolean) => {
    setSelectedLeads((prev) => {
      const next = new Set(prev)
      if (checked) next.add(leadId)
      else next.delete(leadId)
      return next
    })
  }

  const handleSelectAll = (checked: boolean) => {
    setSelectedLeads(checked ? new Set(leads.map((lead) => lead._id)) : new Set())
  }

  const handleOpenDialog = () => {
    if (selectedLeads.size === 0) {
      toast.error("Please select at least one lead to assign.")
      return
    }
    setIsDialogOpen(true)
  }

  const handleAssignLeads = async () => {
    if (!selectedUserId) {
      toast.error("Please select a member to assign leads to.")
      return
    }

    try {
      setIsAssigning(true)
      const leadIds = Array.from(selectedLeads)

      const result = await assignLeadsBulk(
        { lead_ids: leadIds, user_id: selectedUserId },
        token,
        tokenType
      )

      toast.success(result.message || `Successfully assigned ${result.assigned_count || leadIds.length} lead(s) to member.`)

      await loadData()
      setSelectedLeads(new Set())
      setIsDialogOpen(false)
      setSelectedUserId("")

      if (leads.length <= selectedLeads.size && page > 1) {
        setPage(1)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign leads.")
    } finally {
      setIsAssigning(false)
    }
  }

  const getUserName = (userId: string | null): string => {
    if (!userId) return "Not Assigned"
    const user = users.find((u) => u.id === userId)
    return user ? user.full_name || user.user_name : "Unknown User"
  }

  const allSelected = leads.length > 0 && leads.every((lead) => selectedLeads.has(lead._id))

  const getPageNumbers = React.useCallback(() => {
    const pages: Array<number | "ellipsis"> = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
      return pages
    }
    if (page <= 3) {
      pages.push(1, 2, 3, "ellipsis", totalPages)
      return pages
    }
    if (page >= totalPages - 2) {
      pages.push(1, "ellipsis", totalPages - 2, totalPages - 1, totalPages)
      return pages
    }
    pages.push(1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages)
    return pages
  }, [page, totalPages])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Lead Assignment</h1>
          <p className="text-muted-foreground mt-2">Assign leads to your team members</p>
        </div>
        <Button
          onClick={handleOpenDialog}
          disabled={selectedLeads.size === 0}
          className="bg-black text-white hover:bg-black/80"
        >
          <IconUserPlus className="mr-2" />
          Assign Selected ({selectedLeads.size})
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Total Leads</div>
            <div className="text-2xl font-bold text-blue-600">{totalLeads}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Assigned Leads</div>
            <div className="text-2xl font-bold text-orange-600">{assignedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Unassigned Leads</div>
            <div className="text-2xl font-bold text-red-600">{unassignedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Selected</div>
            <div className="text-2xl font-bold text-purple-600">{selectedLeads.size}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex flex-1 items-center gap-2 pr-3 flex-wrap md:flex-nowrap md:overflow-x-auto">
          <div className="relative w-56 shrink-0">
            <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyFilters()
              }}
              placeholder="Search leads..."
              className="pl-8"
            />
          </div>

          <Select value={assignedFilterInput || "ALL"} onValueChange={(v) => setAssignedFilterInput(v as AssignedFilter)}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Currently Assigned" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Currently Assigned</SelectItem>
              <SelectItem value="ASSIGNED">Assigned</SelectItem>
              <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
            </SelectContent>
          </Select>

          <Select value={teacherInput || "ALL_TEACHERS"} onValueChange={(v) => setTeacherInput(v === "ALL_TEACHERS" ? "" : v)}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Member" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL_TEACHERS">Member</SelectItem>
              {users.map((user) => (
                <SelectItem key={user.id} value={user.id}>{user.full_name || user.user_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={leadAgeInput || "ALL"} onValueChange={(v) => setLeadAgeInput(v as LeadAgeFilter)}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Lead Stage" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Lead Stage</SelectItem>
              <SelectItem value="NEW">New Lead</SelectItem>
              <SelectItem value="OLD">Old Lead</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={applyFilters}><IconFilter className="mr-2" />Apply</Button>
          <Button variant="destructive" onClick={resetFilters}>Reset</Button>
        </div>

        <div className="flex items-center gap-2">
          <Select value={String(limit)} onValueChange={(value) => { setLimit(Number(value)); setPage(1); }}>
            <SelectTrigger id="limit-select" className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="150">150</SelectItem>
              <SelectItem value="200">200</SelectItem>
              <SelectItem value="250">250</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="text-sm">
        Showing <span className="font-bold">{leads.length}</span> of  <span className="font-bold">{totalLeads}</span> leads (Page <span className="font-bold">{page}</span> of <span className="font-bold">{totalPages}</span>)
      </div>

      <div className="rounded-md border">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Select Leads to Assign</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white hover:bg-black/80">
              <TableHead className="text-white w-12 text-center">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) => handleSelectAll(checked === true)}
                  aria-label="Select all"
                  className="border-white data-[state=checked]:bg-white data-[state=checked]:text-black"
                />
              </TableHead>
              <TableHead className="text-white">Lead Name</TableHead>
              <TableHead className="text-white">Lead ID</TableHead>
              <TableHead className="text-white">Company</TableHead>
              <TableHead className="text-white">Stage</TableHead>
              <TableHead className="text-white">Currently Assigned To</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell className="text-center"><Skeleton className="h-4 w-4 mx-auto" /></TableCell>
                  {Array.from({ length: 5 }).map((__, j) => (<TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>))}
                </TableRow>
              ))
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No leads found.
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => (
                <TableRow key={lead._id} data-state={selectedLeads.has(lead._id) && "selected"}>
                  <TableCell className="text-center">
                    <Checkbox
                      checked={selectedLeads.has(lead._id)}
                      onCheckedChange={(checked) => handleSelectLead(lead._id, checked === true)}
                      aria-label={`Select ${lead.student_name}`}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{lead.student_name}</TableCell>
                  <TableCell>{lead.leadId}</TableCell>
                  <TableCell>{lead.parent_name || "N/A"}</TableCell>
                  <TableCell><Badge variant="secondary">{lead.crm_stage}</Badge></TableCell>
                  <TableCell>
                    {lead.assigned_to ? (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        {getUserName(lead.assigned_to)}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 text-gray-500">
                        Not Assigned
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="mt-4 flex items-center justify-between px-4 pb-4">
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="pagination-limit" className="text-sm text-muted-foreground">View:</Label>
              <Select value={String(limit)} onValueChange={(value) => { setLimit(Number(value)); setPage(1); }}>
                <SelectTrigger id="pagination-limit" className="w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                  <SelectItem value="150">150</SelectItem>
                  <SelectItem value="200">200</SelectItem>
                  <SelectItem value="250">250</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={!hasPrev}
                    onClick={(e) => {
                      e.preventDefault()
                      if (hasPrev) setPage((p) => Math.max(1, p - 1))
                    }}
                    className={!hasPrev ? "pointer-events-none opacity-50" : undefined}
                  />
                </PaginationItem>
                {getPageNumbers().map((p, idx) => (
                  <PaginationItem key={`${p}-${idx}`}>
                    {p === "ellipsis" ? (
                      <span className="px-2 select-none">. .</span>
                    ) : (
                      <PaginationLink
                        href="#"
                        isActive={p === page}
                        onClick={(e) => {
                          e.preventDefault()
                          if (p !== page) setPage(p as number)
                        }}
                      >
                        {p}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-disabled={!hasNext}
                    onClick={(e) => {
                      e.preventDefault()
                      if (hasNext) setPage((p) => Math.min(totalPages, p + 1))
                    }}
                    className={!hasNext ? "pointer-events-none opacity-50" : undefined}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Assign Leads to Member</DialogTitle>
            <DialogDescription>
              You have selected {selectedLeads.size} lead(s) to assign.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="member-select">Assign to Member *</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger id="member-select" className="w-full"><SelectValue placeholder="Select a member" /></SelectTrigger>
                <SelectContent className="w-full">
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>{user.full_name || user.user_name} ({user.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); setSelectedUserId(""); }} disabled={isAssigning}>Cancel</Button>
            <Button onClick={handleAssignLeads} disabled={!selectedUserId || isAssigning} className="bg-black text-white hover:bg-black/80">
              {isAssigning ? "Assigning..." : "Assign Leads"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}