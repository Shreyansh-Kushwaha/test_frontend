"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { useRouter } from "next/navigation"

import { fetchLeadManagement, LeadManage, updateLeadManagement, getLeadById, deleteLeads } from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationLink,
} from "@/components/ui/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { IconFilter, IconSearch, IconEye, IconEdit, IconTrash, IconListDetails } from "@tabler/icons-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { AssignTaskDialog } from "./AssignTaskDialog"

export default function LeadsManagement() {
  const router = useRouter()
  const [loading, setLoading] = React.useState(true)
  const [leads, setLeads] = React.useState<LeadManage[]>([])
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(25)
  const [totalPages, setTotalPages] = React.useState(1)
  const [totalLeads, setTotalLeads] = React.useState(0)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)

  // Search State Split for Debouncing
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")

  const [filterCountry, setFilterCountry] = React.useState("")
  const [filterStage, setFilterStage] = React.useState<LeadManage["crm_stage"] | "">("")
  const [filterTrialBooked, setFilterTrialBooked] = React.useState("")
  const [filterAssignedBy, setFilterAssignedBy] = React.useState("")
  const [filterCreatedBy, setFilterCreatedBy] = React.useState("")
  const [selectedLead, setSelectedLead] = React.useState<LeadManage | null>(null)
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [loadingLeadDetails, setLoadingLeadDetails] = React.useState(false)
  const [isAssignTaskDialogOpen, setIsAssignTaskDialogOpen] = React.useState(false)
  const [selectedLeadForTask, setSelectedLeadForTask] = React.useState<LeadManage | null>(null)
  const [isRemarksDialogOpen, setIsRemarksDialogOpen] = React.useState(false)
  const [selectedLeadForRemarks, setSelectedLeadForRemarks] = React.useState<LeadManage | null>(null)
  const [remarksText, setRemarksText] = React.useState("")
  const [isRemarksMode, setIsRemarksMode] = React.useState<"view" | "edit">("view")
  const [isSavingRemarks, setIsSavingRemarks] = React.useState(false)
  const [selectedLeadIds, setSelectedLeadIds] = React.useState<Set<string>>(new Set())
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const authData = React.useMemo(() => ({
    token: Cookies.get("auth_token") ?? "",
    tokenType: Cookies.get("auth_token_type") ?? "Bearer",
    isAdminOrManager: (Cookies.get("auth_is_admin") === "true" || Cookies.get("auth_is_manager") === "true"),
    currentUserId: Cookies.get("auth_user_id") ?? ""
  }), [])

  // 1. Handle Search Debounce Independently
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // 2. Fetch Background Data (Users) Once
  React.useEffect(() => {
    const loadUsers = async () => {
      if (users.length > 0) return
      try {
        const usersRes = await fetchUsers({ page: 1, limit: 1000 }, authData.token, authData.tokenType)
        setUsers(usersRes.users ?? [])
      } catch (err) {
        console.error("Failed to load users dropdown data")
      }
    }
    loadUsers()
  }, [authData, users.length])

  // 3. Fetch Core Data Immediately
  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)

      // OPTIMIZATION: Sending assigned_to directly to backend to skip client filtering
      const apiAssignedTo = (!authData.isAdminOrManager && authData.currentUserId) ? authData.currentUserId : undefined;

      const leadRes = await fetchLeadManagement(authData.token, authData.tokenType, {
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        country: filterCountry || undefined,
        crm_stage: filterStage || undefined,
        trial_booked: filterTrialBooked || undefined,
        assigned_by: filterAssignedBy || undefined,
        created_by: filterCreatedBy || undefined,
        assigned_to: apiAssignedTo // <-- Backend handles it now!
      })

      setLeads(leadRes.data ?? [])
      const p = leadRes.pagination
      setTotalPages(p?.total_pages || 1)
      setTotalLeads(p?.total || 0)
      setHasNext(!!p?.has_next)
      setHasPrev(!!p?.has_prev)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load leads.")
    } finally {
      setLoading(false)
    }
  }, [authData, page, limit, debouncedSearch, filterCountry, filterStage, filterTrialBooked, filterAssignedBy, filterCreatedBy])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const handleSelectAll = (checked: boolean) => {
    setSelectedLeadIds(checked ? new Set(leads.map(l => l._id)) : new Set())
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedLeadIds)
    checked ? next.add(id) : next.delete(id)
    setSelectedLeadIds(next)
  }

  const handleBulkDelete = async () => {
    if (selectedLeadIds.size === 0) return
    try {
      setIsDeleting(true)
      await deleteLeads(Array.from(selectedLeadIds), authData.token, authData.tokenType)
      toast.success("Leads deleted")
      setIsDeleteDialogOpen(false)
      setSelectedLeadIds(new Set())
      loadData()
    } catch (err) {
      toast.error("Deletion failed")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleUpdateLead = async (leadId: string, updates: any) => {
    try {
      const res = await updateLeadManagement(leadId, updates, authData.token, authData.tokenType)
      setLeads(prev => prev.map(l => l._id === leadId ? { ...l, ...res.data } : l))
      toast.success("Updated")
    } catch (err) {
      toast.error("Update failed")
    }
  }

  const getPageNumbers = React.useCallback(() => {
    const pages: Array<number | "ellipsis"> = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else if (page <= 3) {
      pages.push(1, 2, 3, "ellipsis", totalPages)
    } else if (page >= totalPages - 2) {
      pages.push(1, "ellipsis", totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages)
    }
    return pages
  }, [page, totalPages])

  return (
    <div>
      <div className="mb-4 flex flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Leads Management</h1>
          <p className="text-muted-foreground mt-2">Manage and track your leads here.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => { setPage(1); setSearchInput(e.target.value); }}
              placeholder="Search name, email, phone..."
              className="pl-8 w-64"
            />
          </div>
          <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["25", "50", "100", "150", "200", "250"].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {selectedLeadIds.size > 0 && (
          <Button variant="destructive" className="mr-2" onClick={() => setIsDeleteDialogOpen(true)}>
            <IconTrash className="mr-2 size-4" /> Delete ({selectedLeadIds.size})
          </Button>
        )}

        <Select value={filterCountry || "ALL_COUNTRY"} onValueChange={v => { setPage(1); setFilterCountry(v === "ALL_COUNTRY" ? "" : v); }}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Country" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_COUNTRY">All Countries</SelectItem>
            <SelectItem value="United Kingdom">United Kingdom</SelectItem>
            <SelectItem value="Australia">Australia</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterStage || "ALL"} onValueChange={v => { setPage(1); setFilterStage(v === "ALL" ? "" : v as any); }}>
          <SelectTrigger className="w-44"><SelectValue placeholder="CRM Stage" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Lead Stage</SelectItem>
            <SelectItem value="New Lead">New Lead</SelectItem>
            <SelectItem value="Contacted">Contacted</SelectItem>
            <SelectItem value="Demo Booked">Demo Booked</SelectItem>
            <SelectItem value="Follow Up">Follow Up</SelectItem>
            <SelectItem value="Qualified">Qualified</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterTrialBooked || "ALL_TRIAL_BOOKED"} onValueChange={v => { setPage(1); setFilterTrialBooked(v === "ALL_TRIAL_BOOKED" ? "" : v); }}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Trials Booked" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_TRIAL_BOOKED">Trials Booked</SelectItem>
            {["0", "1", "2", "3", "4", "5"].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterAssignedBy || "ALL_ASSIGNED_BY"} onValueChange={v => { setPage(1); setFilterAssignedBy(v === "ALL_ASSIGNED_BY" ? "" : v); }}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Assigned to" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_ASSIGNED_BY">Assigned to</SelectItem>
            {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.full_name || u.user_name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterCreatedBy || "ALL_CREATED_BY"} onValueChange={v => { setPage(1); setFilterCreatedBy(v === "ALL_CREATED_BY" ? "" : v); }}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Created by" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_CREATED_BY">Created by</SelectItem>
            {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.full_name || u.user_name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button variant="outline" onClick={() => loadData()}><IconFilter className="mr-2" /> Apply</Button>
        <Button variant="destructive" onClick={() => {
          setSearchInput(""); setDebouncedSearch(""); setFilterCountry(""); setFilterStage(""); setFilterTrialBooked(""); setFilterAssignedBy(""); setFilterCreatedBy(""); setPage(1); setSelectedLeadIds(new Set());
        }}>Reset</Button>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white hover:bg-black/80">
              <TableHead className="w-[80px] text-white text-center">
                <Checkbox checked={leads.length > 0 && selectedLeadIds.size === leads.length} onCheckedChange={(c) => handleSelectAll(!!c)} className="border-white data-[state=checked]:bg-white data-[state=checked]:text-black" />
              </TableHead>
              <TableHead className="w-[100px] text-white">Sr.No</TableHead>
              <TableHead className="text-white">Lead ID</TableHead>
              <TableHead className="text-white min-w-[150px]">Student Name</TableHead>
              <TableHead className="text-white min-w-[150px]">Parent Name</TableHead>
              <TableHead className="text-white">Email</TableHead>
              <TableHead className="text-white min-w-[120px]">Phone</TableHead>
              <TableHead className="text-white">Grade</TableHead>
              <TableHead className="text-white">Country</TableHead>
              <TableHead className="text-white">Trials Booked</TableHead>
              <TableHead className="text-white">Trials Done</TableHead>
              <TableHead className="text-white">Enrollments</TableHead>
              <TableHead className="text-white min-w-[140px]">CRM Stage</TableHead>
              <TableHead className="text-white min-w-[160px]">Disposition</TableHead>
              <TableHead className="text-white text-center">Remarks</TableHead>
              <TableHead className="text-white min-w-[200px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 16 }).map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}
                </TableRow>
              ))
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={16} className="h-24 text-center text-muted-foreground">
                  No leads found.
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead, idx) => (
                <TableRow key={lead._id} data-state={selectedLeadIds.has(lead._id) && "selected"}>
                  <TableCell className="text-center">
                    <Checkbox checked={selectedLeadIds.has(lead._id)} onCheckedChange={(c) => handleSelectOne(lead._id, !!c)} />
                  </TableCell>
                  <TableCell>{(page - 1) * limit + idx + 1}</TableCell>
                  <TableCell>{lead.leadId}</TableCell>
                  <TableCell>
                    <button onClick={async () => {
                      setIsModalOpen(true); setSelectedLead(null); setLoadingLeadDetails(true);
                      try { const res = await getLeadById(lead._id, authData.token, authData.tokenType); setSelectedLead(res.data); }
                      finally { setLoadingLeadDetails(false); }
                    }} className="font-medium underline text-blue-600">{lead.student_name}</button>
                  </TableCell>
                  <TableCell>{lead.parent_name}</TableCell>
                  <TableCell>{lead.email}</TableCell>
                  <TableCell>{lead.phone}</TableCell>
                  <TableCell>{lead.grade ?? "-"}</TableCell>
                  <TableCell>{lead.country}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button size="xs" variant="outline" className="h-6 w-6 p-0" onClick={() => handleUpdateLead(lead._id, { trial_booked: Math.max(0, (lead.trial_booked ?? 0) - 1) })}>-1</Button>
                      <span className="w-4 text-center">{lead.trial_booked ?? 0}</span>
                      <Button size="xs" variant="outline" className="h-6 w-6 p-0" onClick={() => handleUpdateLead(lead._id, { trial_booked: (lead.trial_booked ?? 0) + 1 })}>+1</Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button size="xs" variant="outline" className="h-6 w-6 p-0" onClick={() => handleUpdateLead(lead._id, { trial_done: false })}>-1</Button>
                      <span className={`text-xs ${lead.trial_done ? "bg-green-500" : "bg-red-500"} text-white px-2 py-0.5 rounded-md`}>{lead.trial_done ? 1 : 0}</span>
                      <Button size="xs" variant="outline" className="h-6 w-6 p-0" onClick={() => handleUpdateLead(lead._id, { trial_done: true })}>+1</Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-center"><Badge className="bg-blue-500">{lead.enrollments ?? 0}</Badge></TableCell>
                  <TableCell>
                    {/* OPTIMIZATION: Using native HTML select instead of Radix to fix DOM rendering freeze */}
                    <select 
                      value={lead.crm_stage} 
                      onChange={(e) => handleUpdateLead(lead._id, { crm_stage: e.target.value })}
                      className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-transparent px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {["New Lead", "Contacted", "Demo Booked", "Follow Up", "Qualified"].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </TableCell>
                  <TableCell>
                    {/* OPTIMIZATION: Native select */}
                    <select 
                      value={lead.disposition} 
                      onChange={(e) => handleUpdateLead(lead._id, { disposition: e.target.value })}
                      className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-transparent px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {["None", "DND", "Wrong Number", "RNR-1", "RNR-2", "RNR-3", "RNR-4", "RNR-5", "Hot Leads", "Client Hangup", "Whatsapp + Email", "Ask Later"].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-center gap-1">
                      <Button size="icon" variant="outline" className={`h-7 w-7 ${lead.remarks ? "bg-black" : ""}`} onClick={() => { setSelectedLeadForRemarks(lead); setRemarksText(lead.remarks || ""); setIsRemarksMode("view"); setIsRemarksDialogOpen(true); }}>
                        <IconEye className={`size-3.5 ${lead.remarks ? "text-white" : "text-black"}`} />
                      </Button>
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => { setSelectedLeadForRemarks(lead); setRemarksText(lead.remarks || ""); setIsRemarksMode("edit"); setIsRemarksDialogOpen(true); }}>
                        <IconEdit className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => router.push(`/demo-booking-form?leadId=${lead._id}`)}>Book Trial</Button>
                      <Button size="sm" className="h-8 text-xs bg-orange-500/80 hover:bg-orange-600/80" onClick={() => { setSelectedLeadForTask(lead); setIsAssignTaskDialogOpen(true); }}>
                        <IconListDetails className="size-3.5 mr-1" />Task
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="p-3 flex items-center justify-between border-t">
          <div className="text-sm">Showing <b>{leads.length}</b> of <b>{totalLeads}</b> leads (Page <b>{page}</b> of <b>{totalPages}</b>)</div>
          <Pagination>
            <PaginationContent>
              <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (hasPrev) setPage(p => p - 1); }} /></PaginationItem>
              {getPageNumbers().map((p, idx) => (
                <PaginationItem key={idx}>
                  {p === "ellipsis" ? <span className="px-2">..</span> : (
                    <PaginationLink href="#" isActive={p === page} onClick={(e) => { e.preventDefault(); setPage(p as number); }}>{p}</PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (hasNext) setPage(p => p + 1); }} /></PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>

      {/* Modals remain exactly the same */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Student Details</DialogTitle></DialogHeader>
          {loadingLeadDetails ? <Skeleton className="h-64 w-full" /> : selectedLead && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-muted-foreground">Student Name</Label><p className="font-medium">{selectedLead.student_name}</p></div>
                <div><Label className="text-muted-foreground">Parent Name</Label><p className="font-medium">{selectedLead.parent_name}</p></div>
                <div><Label className="text-muted-foreground">Email</Label><p className="font-medium">{selectedLead.email}</p></div>
                <div><Label className="text-muted-foreground">Phone</Label><p className="font-medium">{selectedLead.phone}</p></div>
                <div><Label className="text-muted-foreground">Country</Label><p className="font-medium">{selectedLead.country}</p></div>
                <div><Label className="text-muted-foreground">Stage</Label><div><Badge>{selectedLead.crm_stage}</Badge></div></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {selectedLeadForTask && (
        <AssignTaskDialog
          open={isAssignTaskDialogOpen}
          onOpenChange={(v) => { setIsAssignTaskDialogOpen(v); if(!v) setSelectedLeadForTask(null); }}
          leadId={selectedLeadForTask._id}
          studentName={selectedLeadForTask.student_name}
          leadIdDisplay={selectedLeadForTask.leadId}
          onSuccess={() => {}}
        />
      )}

      <Dialog open={isRemarksDialogOpen} onOpenChange={setIsRemarksDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{isRemarksMode === "view" ? "View Remarks" : "Edit Remarks"}</DialogTitle></DialogHeader>
          <div className="py-4">
            {isRemarksMode === "view" ? (
              <div className="p-3 bg-muted rounded min-h-[100px] whitespace-pre-wrap">{remarksText || "No remarks."}</div>
            ) : (
              <Textarea value={remarksText} onChange={(e) => setRemarksText(e.target.value)} rows={5} placeholder="Type your remarks here..." />
            )}
          </div>
          <DialogFooter>
            {isRemarksMode === "view" ? <Button onClick={() => setIsRemarksMode("edit")}>Edit Remarks</Button> : (
              <Button disabled={isSavingRemarks} className="bg-black hover:bg-black/80" onClick={async () => {
                setIsSavingRemarks(true);
                try {
                  await handleUpdateLead(selectedLeadForRemarks!._id, { remarks: remarksText });
                  setIsRemarksDialogOpen(false);
                } finally { setIsSavingRemarks(false); }
              }}>{isSavingRemarks ? "Saving..." : "Save Remarks"}</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm Deletion</DialogTitle></DialogHeader>
          <p>Are you sure you want to delete {selectedLeadIds.size} selected lead(s)? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleBulkDelete} disabled={isDeleting}>{isDeleting ? "Deleting..." : "Confirm Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}