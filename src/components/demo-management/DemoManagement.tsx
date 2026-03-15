"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconSearch, IconCalendar } from "@tabler/icons-react"
import { Separator } from "@/components/ui/separator"

import { fetchDemoManagement, updateDemoManagement, type DemoManagement, type UpdateDemoPayload } from "@/services/leadsService"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationLink,
} from "@/components/ui/pagination"

export default function DemoManagement() {
  const [loading, setLoading] = React.useState(true)
  const [demos, setDemos] = React.useState<DemoManagement[]>([])
  const [searchText, setSearchText] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [limit] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  const [totalDemos, setTotalDemos] = React.useState(0)
  const [statistics, setStatistics] = React.useState({
    total_scheduled: 0,
    total_confirmed: 0,
    total_pending_confirmation: 0,
    total_enrolled: 0,
    total_pending_enrollment: 0,
  })
  const [selectedDemo, setSelectedDemo] = React.useState<DemoManagement | null>(null)
  const [isRescheduleDialogOpen, setIsRescheduleDialogOpen] = React.useState(false)
  const [isCancelDialogOpen, setIsCancelDialogOpen] = React.useState(false)
  const [isUpdating, setIsUpdating] = React.useState(false)
  
  // Reschedule form state
  const [rescheduleDate, setRescheduleDate] = React.useState<Date | undefined>(undefined)
  const [rescheduleTime, setRescheduleTime] = React.useState<string>("")
  const [rescheduleReason, setRescheduleReason] = React.useState<string>("")
  
  // Cancel form state
  const [cancellationReason, setCancellationReason] = React.useState<string>("")
  const [cancelNotes, setCancelNotes] = React.useState<string>("")

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"
  const isAdmin = (Cookies.get("auth_is_admin") ?? "false") === "true"
  const isManager = (Cookies.get("auth_is_manager") ?? "false") === "true"
  const isAdminOrManager = isAdmin || isManager
  const [selectedDemoForHistory, setSelectedDemoForHistory] = React.useState<DemoManagement | null>(null)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = React.useState(false)

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)
      
      // Fetch paginated demo management data
      const response = await fetchDemoManagement(token, tokenType, {
        page,
        limit,
        search: searchText || undefined,
      })

      setDemos(response.data ?? [])

      // Update pagination info
      const p = response.pagination
      if (p) {
        setTotalPages(p.total_pages || 1)
        setHasNext(!!p.has_next)
        setHasPrev(!!p.has_prev)
        setTotalDemos(p.total || 0)
      } else {
        setTotalPages(1)
        setHasNext(false)
        setHasPrev(false)
        setTotalDemos(response.data?.length || 0)
      }

      // Update statistics
      if (response.statistics) {
        setStatistics(response.statistics)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load demo management data."
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, searchText])

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  // Reset to page 1 when search changes
  React.useEffect(() => {
    setPage(1)
  }, [searchText])

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return dateString
    }
  }

  const formatTime = (timeString: string) => {
    try {
      // Handle formats like "12:00", "02:00", etc.
      const [hours, minutes] = timeString.split(":")
      const hour = parseInt(hours, 10)
      const ampm = hour >= 12 ? "PM" : "AM"
      const displayHour = hour % 12 || 12
      return `${displayHour}:${minutes} ${ampm}`
    } catch {
      return timeString
    }
  }

  const getPageNumbers = React.useCallback(() => {
    const pages: Array<number | "ellipsis"> = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
      return pages
    }

    // Near the start: 1 2 3 … N
    if (page <= 3) {
      pages.push(1, 2, 3, "ellipsis", totalPages)
      return pages
    }

    // Near the end: 1 … N-2 N-1 N
    if (page >= totalPages - 2) {
      pages.push(1, "ellipsis", totalPages - 2, totalPages - 1, totalPages)
      return pages
    }

    // Middle: 1 … P-1 P P+1 … N
    pages.push(1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages)
    return pages
  }, [page, totalPages])

  const handleRescheduleClick = (demo: DemoManagement) => {
    setSelectedDemo(demo)
    // Pre-fill with current demo date/time
    if (demo.demo_date) {
      setRescheduleDate(new Date(demo.demo_date))
    }
    setRescheduleTime(demo.demo_time || "")
    setRescheduleReason("")
    setIsRescheduleDialogOpen(true)
  }

  const handleCancelClick = (demo: DemoManagement) => {
    setSelectedDemo(demo)
    setCancellationReason("")
    setCancelNotes("")
    setIsCancelDialogOpen(true)
  }

  const handleReschedule = async () => {
    if (!selectedDemo || !rescheduleDate || !rescheduleTime) {
      toast.error("Please fill in all required fields")
      return
    }

    try {
      setIsUpdating(true)
      const formattedDate = format(rescheduleDate, "yyyy-MM-dd")
      
      const payload: UpdateDemoPayload = {
        action: "reschedule",
        demo_date: formattedDate,
        demo_time: rescheduleTime,
        reschedule_reason: rescheduleReason || undefined,
      }

      await updateDemoManagement(selectedDemo._id, payload, token, tokenType)
      
      toast.success("Demo rescheduled successfully!")
      setIsRescheduleDialogOpen(false)
      setSelectedDemo(null)
      setRescheduleDate(undefined)
      setRescheduleTime("")
      setRescheduleReason("")
      
      // Refresh data
      await loadData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to reschedule demo."
      toast.error(message)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleCancel = async () => {
    if (!selectedDemo) {
      toast.error("No demo selected")
      return
    }

    try {
      setIsUpdating(true)
      
      const payload: UpdateDemoPayload = {
        action: "cancel",
        cancellation_reason: cancellationReason || undefined,
        notes: cancelNotes || undefined,
      }

      await updateDemoManagement(selectedDemo._id, payload, token, tokenType)
      
      toast.success("Demo cancelled successfully!")
      setIsCancelDialogOpen(false)
      setSelectedDemo(null)
      setCancellationReason("")
      setCancelNotes("")
      
      // Refresh data
      await loadData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to cancel demo."
      toast.error(message)
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Demo Management</h1>
        <p className="text-muted-foreground mt-2">Manage and track your product demos here.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Total Demo Booked</div>
            <div className="text-2xl font-bold text-blue-600">{statistics.total_scheduled}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Total Demo Scheduled</div>
            <div className="text-2xl font-bold text-green-600">{statistics.total_confirmed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Pending Demo Scheduled</div>
            <div className="text-2xl font-bold text-orange-600">{statistics.total_pending_confirmation}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Total Enrolled</div>
            <div className="text-2xl font-bold text-purple-600">{statistics.total_enrolled}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">Pending Enrollment</div>
            <div className="text-2xl font-bold text-red-600">{statistics.total_pending_enrollment}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search by student name, lead ID..."
          className="pl-8"
        />
      </div>

      {/* Demos Table */}
      <div className="rounded-md border">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Demo Bookings</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white">
              <TableHead className="text-white">Sr.No</TableHead>
              <TableHead className="text-white">Lead ID</TableHead>
              <TableHead className="text-white">Student Name</TableHead>
              <TableHead className="text-white">Guardian Name</TableHead>
              <TableHead className="text-white">Demo Date</TableHead>
              <TableHead className="text-white">Demo Time</TableHead>
              <TableHead className="text-white">Demo Booked</TableHead>
              <TableHead className="text-white">Demo Scheduled</TableHead>
              <TableHead className="text-white">Demo Booked By</TableHead>
              <TableHead className="text-white">Enrollment Status</TableHead>
              <TableHead className="text-white">Actions</TableHead>
              {isAdminOrManager && <TableHead className="text-white">History</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skeleton-${i}`}>
                  {Array.from({ length: isAdminOrManager ? 11 : 10 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : demos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdminOrManager ? 11 : 10} className="h-24 text-center text-muted-foreground">
                  No demos found.
                </TableCell>
              </TableRow>
            ) : (
              demos.map((demo, index) => {
                const isCancelled = !!demo.cancelled_by || !!demo.cancellation_reason
                return (
                  <TableRow 
                    key={demo._id}
                    className={isCancelled ? "opacity-50" : ""}
                  >
                    <TableCell className={`text-sm ${isCancelled ? "line-through" : ""}`}>
                      {(page - 1) * limit + index + 1}
                    </TableCell>
                    <TableCell className={`text-sm ${isCancelled ? "line-through" : ""}`}>
                      {demo.leadId}
                    </TableCell>
                    <TableCell className={`text-sm font-medium ${isCancelled ? "line-through" : ""}`}>
                      {demo.student_name}
                    </TableCell>
                    <TableCell className={`text-sm ${isCancelled ? "line-through" : ""}`}>
                      {demo.guardian_name || "N/A"}
                    </TableCell>
                    <TableCell className={`text-sm ${isCancelled ? "line-through" : ""}`}>
                      <div className="flex items-center gap-2">
                        <IconCalendar className="size-4 text-muted-foreground" />
                        {formatDate(demo.demo_date)}
                      </div>
                    </TableCell>
                    <TableCell className={`text-sm ${isCancelled ? "line-through" : ""}`}>
                      {formatTime(demo.demo_time)}
                    </TableCell>
                    <TableCell>
                      {demo.is_demo_booked ? (
                        <Badge variant="default" className="bg-green-500">Yes</Badge>
                      ) : (
                        <Badge variant="secondary">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {demo.is_demo_scheduled ? (
                        <Badge variant="default" className="bg-blue-500">Yes</Badge>
                      ) : (
                        <Badge variant="outline">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {demo.agent_name || "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          demo.enrollmentStatus === "enrolled"
                            ? "default"
                            : demo.enrollmentStatus === "pending"
                            ? "secondary"
                            : "outline"
                        }
                        className={
                          demo.enrollmentStatus === "enrolled"
                            ? "bg-purple-500"
                            : demo.enrollmentStatus === "pending"
                            ? "bg-orange-500"
                            : ""
                        }
                      >
                        {demo.enrollmentStatus === "enrolled"
                          ? "Enrolled"
                          : demo.enrollmentStatus === "pending"
                          ? "Pending"
                          : "Not Enrolled"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRescheduleClick(demo)}
                          disabled={isUpdating || isCancelled}
                        >
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleCancelClick(demo)}
                          disabled={isUpdating || isCancelled}
                        >
                          Cancel
                        </Button>
                      </div>
                    </TableCell>
                    {isAdminOrManager && (
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedDemoForHistory(demo)
                            setIsHistoryDialogOpen(true)
                          }}
                        >
                          View History
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
        
        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between px-4 pb-4">
          <div className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </div>
          <div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={!hasPrev}
                    onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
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
                          if (p !== page) setPage(p)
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
                    onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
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

      {/* Reschedule Dialog */}
      <Dialog open={isRescheduleDialogOpen} onOpenChange={setIsRescheduleDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Reschedule Demo</DialogTitle>
            <DialogDescription>
              Update the demo date and time for {selectedDemo?.student_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reschedule-date">Demo Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !rescheduleDate && "text-muted-foreground"
                      )}
                    >
                      {rescheduleDate ? (
                        format(rescheduleDate, "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                      <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={rescheduleDate}
                      onSelect={setRescheduleDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reschedule-time">Demo Time *</Label>
                <TimePicker
                  value={rescheduleTime}
                  onChange={setRescheduleTime}
                  placeholder="--:--"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reschedule-reason">Reschedule Reason (Optional)</Label>
              <Textarea
                id="reschedule-reason"
                placeholder="Enter reason for rescheduling..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsRescheduleDialogOpen(false)
                setRescheduleDate(undefined)
                setRescheduleTime("")
                setRescheduleReason("")
              }}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              disabled={!rescheduleDate || !rescheduleTime || isUpdating}
              className="bg-black text-white"
            >
              {isUpdating ? "Rescheduling..." : "Reschedule Demo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Cancel Demo</DialogTitle>
            <DialogDescription>
              Cancel the demo for {selectedDemo?.student_name}. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cancellation-reason">Cancellation Reason (Optional)</Label>
              <Textarea
                id="cancellation-reason"
                placeholder="Enter reason for cancellation..."
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cancel-notes">Notes (Optional)</Label>
              <Textarea
                id="cancel-notes"
                placeholder="Add any additional notes..."
                value={cancelNotes}
                onChange={(e) => setCancelNotes(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCancelDialogOpen(false)
                setCancellationReason("")
                setCancelNotes("")
              }}
              disabled={isUpdating}
            >
              Close
            </Button>
            <Button
              onClick={handleCancel}
              variant="destructive"
              disabled={isUpdating}
            >
              {isUpdating ? "Cancelling..." : "Cancel Demo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View History Dialog */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Demo History</DialogTitle>
            <DialogDescription>
              Complete history and details for {selectedDemoForHistory?.student_name}
            </DialogDescription>
          </DialogHeader>
          
          {selectedDemoForHistory && (
            <div className="space-y-4 py-4">
              {/* Basic Demo Information */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconCalendar className="size-5" />
                  <span>Demo Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Lead ID</div>
                    <div className="font-medium">{selectedDemoForHistory.leadId || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Student Name</div>
                    <div className="font-medium">{selectedDemoForHistory.student_name || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Guardian Name</div>
                    <div className="font-medium">{selectedDemoForHistory.guardian_name || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Date</div>
                    <div className="font-medium">{formatDate(selectedDemoForHistory.demo_date)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Time</div>
                    <div className="font-medium">{formatTime(selectedDemoForHistory.demo_time)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Booked</div>
                    <div className="font-medium">
                      {selectedDemoForHistory.is_demo_booked ? (
                        <Badge variant="default" className="bg-green-500">Yes</Badge>
                      ) : (
                        <Badge variant="secondary">No</Badge>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Scheduled</div>
                    <div className="font-medium">
                      {selectedDemoForHistory.is_demo_scheduled ? (
                        <Badge variant="default" className="bg-blue-500">Yes</Badge>
                      ) : (
                        <Badge variant="outline">No</Badge>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Enrollment Status</div>
                    <div className="font-medium">
                      <Badge
                        variant={
                          selectedDemoForHistory.enrollmentStatus === "enrolled"
                            ? "default"
                            : selectedDemoForHistory.enrollmentStatus === "pending"
                            ? "secondary"
                            : "outline"
                        }
                        className={
                          selectedDemoForHistory.enrollmentStatus === "enrolled"
                            ? "bg-purple-500"
                            : selectedDemoForHistory.enrollmentStatus === "pending"
                            ? "bg-orange-500"
                            : ""
                        }
                      >
                        {selectedDemoForHistory.enrollmentStatus === "enrolled"
                          ? "Enrolled"
                          : selectedDemoForHistory.enrollmentStatus === "pending"
                          ? "Pending"
                          : "Not Enrolled"}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reschedule History */}
              {(selectedDemoForHistory.rescheduled_by || selectedDemoForHistory.reschedule_reason || selectedDemoForHistory.rescheduled_at) && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-lg font-semibold">
                      <IconCalendar className="size-5" />
                      <span>Reschedule History</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pl-7">
                      {selectedDemoForHistory.rescheduled_by && (
                        <div>
                          <div className="text-sm text-muted-foreground">Rescheduled By</div>
                          <div className="font-medium">{selectedDemoForHistory.rescheduled_by_name}</div>
                        </div>
                      )}
                      {selectedDemoForHistory.rescheduled_at && (
                        <div>
                          <div className="text-sm text-muted-foreground">Rescheduled At</div>
                          <div className="font-medium">
                            {formatDate(selectedDemoForHistory.rescheduled_at)}
                            {selectedDemoForHistory.rescheduled_at_time && ` ${formatTime(selectedDemoForHistory.rescheduled_at_time)}`}
                          </div>
                        </div>
                      )}
                      {selectedDemoForHistory.reschedule_reason && (
                        <div className="col-span-2">
                          <div className="text-sm text-muted-foreground">Reschedule Reason</div>
                          <div className="font-medium">{selectedDemoForHistory.reschedule_reason}</div>
                        </div>
                      )}
                      {selectedDemoForHistory.previous_demo_date && (
                        <div>
                          <div className="text-sm text-muted-foreground">Previous Demo Date</div>
                          <div className="font-medium">{formatDate(selectedDemoForHistory.previous_demo_date)}</div>
                        </div>
                      )}
                      {selectedDemoForHistory.previous_demo_time && (
                        <div>
                          <div className="text-sm text-muted-foreground">Previous Demo Time</div>
                          <div className="font-medium">{formatTime(selectedDemoForHistory.previous_demo_time)}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Cancel History */}
              {(selectedDemoForHistory.cancelled_by || selectedDemoForHistory.cancellation_reason || selectedDemoForHistory.cancelled_at) && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-lg font-semibold">
                      <IconCalendar className="size-5" />
                      <span>Cancel History</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pl-7">
                      {selectedDemoForHistory.cancelled_by && (
                        <div>
                          <div className="text-sm text-muted-foreground">Cancelled By</div>
                          <div className="font-medium">{selectedDemoForHistory.cancelled_by_name}</div>
                        </div>
                      )}
                      {selectedDemoForHistory.cancelled_at && (
                        <div>
                          <div className="text-sm text-muted-foreground">Cancelled At</div>
                          <div className="font-medium">
                            {formatDate(selectedDemoForHistory.cancelled_at)}
                            {selectedDemoForHistory.cancelled_at_time && ` ${formatTime(selectedDemoForHistory.cancelled_at_time)}`}
                          </div>
                        </div>
                      )}
                      {selectedDemoForHistory.cancellation_reason && (
                        <div className="col-span-2">
                          <div className="text-sm text-muted-foreground">Cancellation Reason</div>
                          <div className="font-medium">{selectedDemoForHistory.cancellation_reason}</div>
                        </div>
                      )}
                      {selectedDemoForHistory.cancel_notes && (
                        <div className="col-span-2">
                          <div className="text-sm text-muted-foreground">Cancel Notes</div>
                          <div className="font-medium">{selectedDemoForHistory.cancel_notes}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Show message if no history */}
              {!selectedDemoForHistory.rescheduled_by && 
               !selectedDemoForHistory.cancelled_by && 
               !selectedDemoForHistory.reschedule_reason && 
               !selectedDemoForHistory.cancellation_reason && (
                <div className="text-center text-muted-foreground py-8">
                  No history available for this demo.
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsHistoryDialogOpen(false)
                setSelectedDemoForHistory(null)
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

