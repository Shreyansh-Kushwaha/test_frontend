"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconSearch, IconEdit, IconCalendar, IconConfettiFilled, IconLoader, IconX, IconEye } from "@tabler/icons-react"
import { fetchDemoScheduled, getDemoDetailsById, editDemoScheduled, type DemoScheduled, type DemoDetails, type EditDemoPayload } from "@/services/leadsService"
import { ConfirmDemoDialog } from "./ConfirmDemoDialog"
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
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
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

function formatDate(dateString: string): string {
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

function formatTime(timeString: string): string {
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

function isRescheduledDemo(demo: DemoScheduled): boolean {
  // `DemoScheduled` list rows may include (or omit) these fields depending on backend response.
  // Presence of any marker means the demo has been rescheduled.
  const anyDemo = demo as any
  return !!(
    anyDemo.rescheduled_by ||
    anyDemo.rescheduled_at ||
    anyDemo.reschedule_reason ||
    anyDemo.previous_demo_date ||
    anyDemo.previous_demo_time ||
    anyDemo.rescheduled_by_name
  )
}

function isDemoScheduledUI(demo: DemoScheduled): boolean {
  // Keep current logic: confirm demo => Yes.
  // Add: rescheduled demo => Yes.
  return !!demo.is_demo_scheduled || isRescheduledDemo(demo)
}

export default function DemoScheduled() {
  const [loading, setLoading] = React.useState(true)
  const [demos, setDemos] = React.useState<DemoScheduled[]>([])
  const [searchText, setSearchText] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [limit] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  const [totalDemos, setTotalDemos] = React.useState(0)
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = React.useState(false)
  const [selectedDemo, setSelectedDemo] = React.useState<DemoScheduled | null>(null)
  
  // Filter states
  const [statusFilter, setStatusFilter] = React.useState<string>("")
  const [isDemoScheduledFilter, setIsDemoScheduledFilter] = React.useState<string>("")
  const [countryFilter, setCountryFilter] = React.useState<string>("")
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = React.useState<string>("")
  const [demoDateFilter, setDemoDateFilter] = React.useState<Date | undefined>(undefined)

  // Edit Demo Dialog State
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [editingDemo, setEditingDemo] = React.useState<DemoScheduled | null>(null)
  const [editDemoDetails, setEditDemoDetails] = React.useState<DemoDetails | null>(null)
  const [isLoadingDemoDetails, setIsLoadingDemoDetails] = React.useState(false)
  const [isEditSubmitting, setIsEditSubmitting] = React.useState(false)
  
  // View Details Dialog State
  const [isViewDetailsDialogOpen, setIsViewDetailsDialogOpen] = React.useState(false)
  const [viewingDemo, setViewingDemo] = React.useState<DemoScheduled | null>(null)
  const [viewDemoDetails, setViewDemoDetails] = React.useState<DemoDetails | null>(null)
  const [isLoadingViewDetails, setIsLoadingViewDetails] = React.useState(false)
  
  // Edit Form State
  const [editAgentName, setEditAgentName] = React.useState("")
  const [editStudentName, setEditStudentName] = React.useState("")
  const [editGuardianName, setEditGuardianName] = React.useState("")
  const [editGuardianRelation, setEditGuardianRelation] = React.useState("")
  const [editGrade, setEditGrade] = React.useState("")
  const [editSchool, setEditSchool] = React.useState("")
  const [editCountry, setEditCountry] = React.useState("")
  const [editCity, setEditCity] = React.useState("")
  const [editCountryCode, setEditCountryCode] = React.useState("")
  const [editStudentContactNumber, setEditStudentContactNumber] = React.useState("")
  const [editIsWhatsApp, setEditIsWhatsApp] = React.useState<"Yes" | "No" | undefined>(undefined)
  const [editDemoSessionSubject, setEditDemoSessionSubject] = React.useState("")
  const [editDemoDate, setEditDemoDate] = React.useState<Date | undefined>(undefined)
  const [editDemoTime, setEditDemoTime] = React.useState("")
  const [editStudentTimeZone, setEditStudentTimeZone] = React.useState("")
  const [editPreferredTopic, setEditPreferredTopic] = React.useState("")
  const [editConversationWithParents, setEditConversationWithParents] = React.useState("")
  const [editPreviousClassFeedback, setEditPreviousClassFeedback] = React.useState("")

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"


  // Reset to page 1 when filters change
  React.useEffect(() => {
    setPage(1)
  }, [searchText, statusFilter, isDemoScheduledFilter, countryFilter, enrollmentStatusFilter, demoDateFilter])

  // Update loadData to include filters
  const loadDataWithSearch = React.useCallback(async () => {
    try {
      setLoading(true)
      
      const params: {
        page: number
        limit: number
        search?: string
        status?: string
        is_demo_scheduled?: boolean
        country?: string
        enrollmentStatus?: string
        demo_date?: string
      } = {
        page,
        limit,
      }
      
      if (searchText.trim()) {
        params.search = searchText.trim()
      }
      
      if (statusFilter) {
        params.status = statusFilter
      }
      
      if (isDemoScheduledFilter === "true") {
        params.is_demo_scheduled = true
      } else if (isDemoScheduledFilter === "false") {
        params.is_demo_scheduled = false
      }
      
      if (countryFilter) {
        params.country = countryFilter
      }
      
      if (enrollmentStatusFilter) {
        params.enrollmentStatus = enrollmentStatusFilter
      }
      
      if (demoDateFilter) {
        params.demo_date = format(demoDateFilter, "yyyy-MM-dd")
      }
      
      const response = await fetchDemoScheduled(token, tokenType, params)

      // Sort demos: non-scheduled first, scheduled last
      const sortedDemos = (response.data ?? []).sort((a, b) => {
        const aScheduled = isDemoScheduledUI(a)
        const bScheduled = isDemoScheduledUI(b)
        if (aScheduled === bScheduled) return 0
        return aScheduled ? 1 : -1
      })
      
      setDemos(sortedDemos)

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
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load demo scheduled data."
      toast.error(message)
      setDemos([])
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, searchText, statusFilter, isDemoScheduledFilter, countryFilter, enrollmentStatusFilter, demoDateFilter])

  React.useEffect(() => {
    void loadDataWithSearch()
  }, [loadDataWithSearch])

  // Check if any filters are active
  const hasActiveFilters = React.useMemo(() => {
    return !!(
      searchText.trim() ||
      statusFilter ||
      isDemoScheduledFilter ||
      countryFilter ||
      enrollmentStatusFilter ||
      demoDateFilter
    )
  }, [searchText, statusFilter, isDemoScheduledFilter, countryFilter, enrollmentStatusFilter, demoDateFilter])

  // Clear all filters
  const clearFilters = () => {
    setSearchText("")
    setStatusFilter("")
    setIsDemoScheduledFilter("")
    setCountryFilter("")
    setEnrollmentStatusFilter("")
    setDemoDateFilter(undefined)
  }

  // Calculate statistics from data
  const statistics = React.useMemo(() => {
    const total = demos.length
    const booked = demos.filter(d => d.is_demo_booked).length
    const scheduled = demos.filter(d => isDemoScheduledUI(d)).length
    const pending = booked - scheduled
    const enrolled = demos.filter(d => d.enrollmentStatus === "enrolled").length
    const pendingEnrollment = demos.filter(d => d.enrollmentStatus === "pending").length
    
    return {
      total_scheduled: booked,
      total_confirmed: scheduled,
      total_pending_confirmation: pending,
      total_enrolled: enrolled,
      total_pending_enrollment: pendingEnrollment,
    }
  }, [demos])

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

  const handleEdit = async (demo: DemoScheduled) => {
    setEditingDemo(demo)
    setIsEditDialogOpen(true)
    setIsLoadingDemoDetails(true)
    
    try {
      const response = await getDemoDetailsById(demo._id, token, tokenType)
      const details = response.data
      setEditDemoDetails(details)
      
      // Prefill form with existing data
      setEditAgentName(details.agent_name || "")
      setEditStudentName(details.student_name || demo.student_name || "")
      setEditGuardianName(details.guardian_name || demo.guardian_name || "")
      setEditGuardianRelation(details.guardian_relation || "")
      setEditGrade(details.grade || demo.grade || "")
      setEditSchool(details.school || "")
      setEditCountry(details.country || demo.country || "")
      setEditCity(details.city || "")
      setEditCountryCode(details.country_code || "")
      setEditStudentContactNumber(details.student_contact_number || details.phone || demo.phone || "")
      setEditIsWhatsApp(details.is_whatsapp as "Yes" | "No" | undefined)
      setEditDemoSessionSubject(details.demo_session_subject || demo.demo_session_subject || "")
      setEditDemoDate(details.demo_date ? new Date(details.demo_date) : demo.demo_date ? new Date(demo.demo_date) : undefined)
      setEditDemoTime(details.demo_time || demo.demo_time || "")
      setEditStudentTimeZone(details.student_time_zone || "")
      setEditPreferredTopic(details.preferred_topic || "")
      setEditConversationWithParents(details.conversation_with_parents || "")
      setEditPreviousClassFeedback(details.previous_class_feedback || "")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load demo details."
      toast.error(message)
      setIsEditDialogOpen(false)
    } finally {
      setIsLoadingDemoDetails(false)
    }
  }

  const handleEditSubmit = async () => {
    if (!editingDemo) return

    try {
      setIsEditSubmitting(true)
      
      const payload: EditDemoPayload = {
        action: "edit",
        demo_date: editDemoDate ? format(editDemoDate, "yyyy-MM-dd") : undefined,
        demo_time: editDemoTime || undefined,
        demo_session_subject: editDemoSessionSubject || undefined,
        guardian_name: editGuardianName || undefined,
        student_name: editStudentName || undefined,
        grade: editGrade || undefined,
        city: editCity || undefined,
        country: editCountry || undefined,
        country_code: editCountryCode || undefined,
        student_contact_number: editStudentContactNumber || undefined,
        is_whatsapp: editIsWhatsApp || undefined,
        school: editSchool || undefined,
        guardian_relation: editGuardianRelation || undefined,
        previous_class_feedback: editPreviousClassFeedback || undefined,
        student_time_zone: editStudentTimeZone || undefined,
        preferred_topic: editPreferredTopic || undefined,
        conversation_with_parents: editConversationWithParents || undefined,
        agent_name: editAgentName || undefined,
      }
      
      await editDemoScheduled(editingDemo._id, payload, token, tokenType)
      toast.success("Demo updated successfully!")
      setIsEditDialogOpen(false)
      resetEditForm()
      // Refresh data
      void loadDataWithSearch()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update demo."
      toast.error(message)
    } finally {
      setIsEditSubmitting(false)
    }
  }

  const resetEditForm = () => {
    setEditingDemo(null)
    setEditDemoDetails(null)
    setEditAgentName("")
    setEditStudentName("")
    setEditGuardianName("")
    setEditGuardianRelation("")
    setEditGrade("")
    setEditSchool("")
    setEditCountry("")
    setEditCity("")
    setEditCountryCode("")
    setEditStudentContactNumber("")
    setEditIsWhatsApp(undefined)
    setEditDemoSessionSubject("")
    setEditDemoDate(undefined)
    setEditDemoTime("")
    setEditStudentTimeZone("")
    setEditPreferredTopic("")
    setEditConversationWithParents("")
    setEditPreviousClassFeedback("")
  }

  const handleConfirmDemo = (demo: DemoScheduled) => {
    setSelectedDemo(demo)
    setIsConfirmDialogOpen(true)
  }

  const handleConfirmSuccess = () => {
    setSelectedDemo(null)
    void loadDataWithSearch()
  }

  const handleViewDetails = async (demo: DemoScheduled) => {
    setViewingDemo(demo)
    setIsViewDetailsDialogOpen(true)
    setIsLoadingViewDetails(true)
    
    try {
      const response = await getDemoDetailsById(demo._id, token, tokenType)
      setViewDemoDetails(response.data)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load demo details."
      toast.error(message)
      setIsViewDetailsDialogOpen(false)
    } finally {
      setIsLoadingViewDetails(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Demo Scheduled</h1>
        <p className="text-muted-foreground mt-2">View all scheduled demos synced from external systems.</p>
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

      {/* Filters Section */}
      <div className="mb-3 flex items-center gap-2">
        {/* Search */}
        <div className="relative w-full">
          <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="pl-8 w-full"
          />
        </div>

        {/* Status Filter */}
        {(() => {
          const STATUS_ALL = "ALL_STATUS"
          const selectedStatus = (statusFilter || STATUS_ALL) as string
          return (
            <Select
              value={selectedStatus}
              onValueChange={(v) => {
                setPage(1)
                if (v === STATUS_ALL) {
                  setStatusFilter("")
                } else {
                  setStatusFilter(v)
                }
              }}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={STATUS_ALL}>All Statuses</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
              </SelectContent>
            </Select>
          )
        })()}

        {/* Demo Scheduled Filter */}
        {(() => {
          const DEMO_SCHEDULED_ALL = "ALL_DEMO_SCHEDULED"
          const selectedDemoScheduled = (isDemoScheduledFilter || DEMO_SCHEDULED_ALL) as string
          return (
            <Select
              value={selectedDemoScheduled}
              onValueChange={(v) => {
                setPage(1)
                if (v === DEMO_SCHEDULED_ALL) {
                  setIsDemoScheduledFilter("")
                } else {
                  setIsDemoScheduledFilter(v)
                }
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Demo Scheduled" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEMO_SCHEDULED_ALL}>Demo Scheduled</SelectItem>
                <SelectItem value="true">Yes</SelectItem>
                <SelectItem value="false">No</SelectItem>
              </SelectContent>
            </Select>
          )
        })()}

        {/* Country Filter */}
        <Input
          value={countryFilter}
          onChange={(e) => {
            setPage(1)
            setCountryFilter(e.target.value)
          }}
          placeholder="Country"
          className="w-40"
        />

        {/* Enrollment Status Filter */}
        {(() => {
          const ENROLLMENT_ALL = "ALL_ENROLLMENT"
          const selectedEnrollment = (enrollmentStatusFilter || ENROLLMENT_ALL) as string
          return (
            <Select
              value={selectedEnrollment}
              onValueChange={(v) => {
                setPage(1)
                if (v === ENROLLMENT_ALL) {
                  setEnrollmentStatusFilter("")
                } else {
                  setEnrollmentStatusFilter(v)
                }
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Enrollment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ENROLLMENT_ALL}>Enrollment Status</SelectItem>
                <SelectItem value="enrolled">Enrolled</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          )
        })()}

        {/* Demo Date Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-48 justify-start text-left font-normal",
                !demoDateFilter && "text-muted-foreground"
              )}
            >
              {demoDateFilter ? (
                format(demoDateFilter, "PPP")
              ) : (
                <span>Demo Date</span>
              )}
              <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={demoDateFilter}
              onSelect={(date) => {
                setPage(1)
                setDemoDateFilter(date)
              }}
              initialFocus
            />
            {demoDateFilter && (
              <div className="p-3 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setPage(1)
                    setDemoDateFilter(undefined)
                  }}
                >
                  Clear date
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {/* Clear All Button */}
        {hasActiveFilters && (
          <Button
            variant="destructive"
            size="sm"
            onClick={clearFilters}
            className="text-white hover:text-white"
          >
            <IconX className="size-4" />
            Clear All
          </Button>
        )}
      </div>

      {/* Demos Table */}
      <div className="rounded-md border">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Demo Scheduled</h2>
        </div>
        <div className="overflow-x-auto">
          <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white">
              <TableHead className="text-white">Sr.No</TableHead>
              <TableHead className="text-white">Student Name</TableHead>
              <TableHead className="text-white">Email</TableHead>
              <TableHead className="text-white">Phone</TableHead>
              <TableHead className="text-white">Demo Date</TableHead>
              <TableHead className="text-white">Demo Time</TableHead>
              <TableHead className="text-white">Demo Booked</TableHead>
              <TableHead className="text-white">Demo Scheduled</TableHead>
              <TableHead className="text-white">Booked By</TableHead>
              <TableHead className="text-white">Booking Date</TableHead>
              <TableHead className="text-white">Demo Teacher</TableHead>
              <TableHead className="text-white">Subject</TableHead>
              <TableHead className="text-white">Country</TableHead>
              <TableHead className="text-white">Grade</TableHead>
              <TableHead className="text-white">Enrollment Status</TableHead>
              <TableHead className="text-white">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skeleton-${i}`}>
                  {Array.from({ length: 17 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : demos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={17} className="h-24 text-center text-muted-foreground">
                  No demo scheduled data found.
                </TableCell>
              </TableRow>
            ) : (
              demos.map((demo, index) => (
                (() => {
                  const isRescheduled = isRescheduledDemo(demo)
                  const isConfirmed = !!demo.is_demo_scheduled
                  const isScheduledDisplay = isConfirmed || isRescheduled
                  const rowClass = cn(
                    isConfirmed && "bg-green-100/80 hover:bg-green-100",
                    !isConfirmed && isRescheduled && "bg-orange-100/80 hover:bg-orange-100"
                  )

                  return (
                <TableRow 
                  key={demo._id}
                  className={rowClass}
                >
                  <TableCell className="text-sm">
                    {(page - 1) * limit + index + 1}
                  </TableCell>
                  <TableCell className="text-sm font-medium">{demo.student_name}</TableCell>
                  <TableCell className="text-sm">{demo.email}</TableCell>
                  <TableCell className="text-sm">{demo.phone}</TableCell>
                  <TableCell className="text-sm">
                    <div className="flex items-center gap-2">
                      <IconCalendar className="size-4 text-muted-foreground" />
                      {formatDate(demo.demo_date)}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{formatTime(demo.demo_time)}</TableCell>
                  <TableCell>
                    {demo.is_demo_booked ? (
                      <Badge variant="default" className="bg-green-500">Yes</Badge>
                    ) : (
                      <Badge variant="secondary">No</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {isScheduledDisplay ? (
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-white",
                          isConfirmed && "bg-green-500",
                          !isConfirmed && isRescheduled && "bg-orange-500"
                        )}
                      >
                        Yes
                      </Badge>
                    ) : (
                      <Badge variant="destructive">No</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    <Badge variant="default" className="bg-blue-500">{demo.agent_name || "-"}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {demo.demo_booking_date ? formatDate(demo.demo_booking_date) : "-"}
                  </TableCell>
                  <TableCell className="text-sm">{demo.demo_teacher_name || "-"}</TableCell>
                  <TableCell className="text-sm">{demo.demo_session_subject || "-"}</TableCell>
                  <TableCell className="text-sm">{demo.country || "-"}</TableCell>
                  <TableCell className="text-sm">{demo.grade || "-"}</TableCell>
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
                    {(() => {
                      const isViewOnly = isDemoScheduledUI(demo)

                      return isViewOnly ? (
                      <Button
                        size="sm"
                        variant="default"
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={() => handleViewDetails(demo)}
                      >
                        <IconEye className="size-4" />
                        <span>View Details</span>
                      </Button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(demo)}
                        >
                          <IconEdit className="size-4" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleConfirmDemo(demo)}
                        >
                          <IconConfettiFilled className="size-4" />
                          <span>Confirm Demo</span>
                        </Button>
                      </div>
                    )
                    })()}
                  </TableCell>
                </TableRow>
                  )
                })()
              ))
            )}
          </TableBody>
        </Table>
        </div>
        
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

      {/* Confirm Demo Dialog */}
      <ConfirmDemoDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
        demo={selectedDemo}
        onSuccess={handleConfirmSuccess}
      />

      {/* Edit Demo Dialog */}
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open)
          if (!open) {
            resetEditForm()
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Demo Booking</DialogTitle>
            <DialogDescription>
              Update the demo booking details for this student.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-6 py-4 pr-2">
              {/* Agent Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Agent Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-agent-name">Agent Name</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Input
                      id="edit-agent-name"
                      value={editAgentName}
                      onChange={(e) => setEditAgentName(e.target.value)}
                      placeholder="Enter agent name"
                    />
                  )}
                </div>
              </div>

              {/* Student Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Student Details</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-student-name">Student Name *</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-student-name"
                        value={editStudentName}
                        onChange={(e) => setEditStudentName(e.target.value)}
                        placeholder="Enter student name"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-guardian-name">Guardian Name *</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-guardian-name"
                        value={editGuardianName}
                        onChange={(e) => setEditGuardianName(e.target.value)}
                        placeholder="Enter guardian name"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-guardian-relation">Guardian Relation</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Select value={editGuardianRelation} onValueChange={setEditGuardianRelation}>
                        <SelectTrigger id="edit-guardian-relation">
                          <SelectValue placeholder="Select relation" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Father">Father</SelectItem>
                          <SelectItem value="Mother">Mother</SelectItem>
                          <SelectItem value="Guardian">Guardian</SelectItem>
                          <SelectItem value="Parent">Parent</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-grade">Grade *</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Select value={editGrade} onValueChange={setEditGrade}>
                        <SelectTrigger id="edit-grade">
                          <SelectValue placeholder="Select grade" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Grade 1">Grade 1</SelectItem>
                          <SelectItem value="Grade 2">Grade 2</SelectItem>
                          <SelectItem value="Grade 3">Grade 3</SelectItem>
                          <SelectItem value="Grade 4">Grade 4</SelectItem>
                          <SelectItem value="Grade 5">Grade 5</SelectItem>
                          <SelectItem value="Grade 6">Grade 6</SelectItem>
                          <SelectItem value="Grade 7">Grade 7</SelectItem>
                          <SelectItem value="Grade 8">Grade 8</SelectItem>
                          <SelectItem value="Grade 9">Grade 9</SelectItem>
                          <SelectItem value="Grade 10">Grade 10</SelectItem>
                          <SelectItem value="Grade 11">Grade 11</SelectItem>
                          <SelectItem value="Grade 12">Grade 12</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-school">School</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-school"
                        value={editSchool}
                        onChange={(e) => setEditSchool(e.target.value)}
                        placeholder="Enter school name"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-country">Country</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-country"
                        value={editCountry}
                        onChange={(e) => setEditCountry(e.target.value)}
                        placeholder="Enter country"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-city">City</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-city"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        placeholder="Enter city"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-country-code">Country Code</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Select value={editCountryCode} onValueChange={setEditCountryCode}>
                        <SelectTrigger id="edit-country-code">
                          <SelectValue placeholder="Select country code" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="+44">+44 (UK)</SelectItem>
                          <SelectItem value="+61">+61 (AUS)</SelectItem>
                          <SelectItem value="+1">+1 (USA/Canada)</SelectItem>
                          <SelectItem value="+91">+91 (India)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-contact-number">Contact Number</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Input
                        id="edit-contact-number"
                        value={editStudentContactNumber}
                        onChange={(e) => setEditStudentContactNumber(e.target.value)}
                        placeholder="Enter contact number"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Is this number on WhatsApp?</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <RadioGroup
                        value={editIsWhatsApp}
                        onValueChange={(value) => setEditIsWhatsApp(value as "Yes" | "No")}
                        className="flex flex-row space-x-6 pt-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="Yes" id="edit-whatsapp-yes" />
                          <Label htmlFor="edit-whatsapp-yes" className="font-normal">Yes</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="No" id="edit-whatsapp-no" />
                          <Label htmlFor="edit-whatsapp-no" className="font-normal">No</Label>
                        </div>
                      </RadioGroup>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-previous-feedback">Previous Class Feedback</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-20 w-full" />
                  ) : (
                    <Textarea
                      id="edit-previous-feedback"
                      value={editPreviousClassFeedback}
                      onChange={(e) => setEditPreviousClassFeedback(e.target.value)}
                      placeholder="Enter previous class feedback (optional)"
                      className="min-h-[80px]"
                    />
                  )}
                </div>
              </div>

              {/* Demo Class Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Demo Class Details</h3>

                <div className="space-y-2">
                  <Label htmlFor="edit-demo-subject">Demo Session Subject *</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select value={editDemoSessionSubject} onValueChange={setEditDemoSessionSubject}>
                      <SelectTrigger id="edit-demo-subject">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="English">English</SelectItem>
                        <SelectItem value="Mathematics">Mathematics</SelectItem>
                        <SelectItem value="Verbal reasoning">Verbal reasoning</SelectItem>
                        <SelectItem value="Non Verbal reasoning">Non Verbal reasoning</SelectItem>
                        <SelectItem value="Science">Science</SelectItem>
                        <SelectItem value="Chemistry">Chemistry</SelectItem>
                        <SelectItem value="Physics">Physics</SelectItem>
                        <SelectItem value="Biology">Biology</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Demo Date *</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !editDemoDate && "text-muted-foreground"
                            )}
                          >
                            {editDemoDate ? (
                              format(editDemoDate, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={editDemoDate}
                            onSelect={setEditDemoDate}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-demo-time">Demo Time *</Label>
                    {isLoadingDemoDetails ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                      <TimePicker
                        value={editDemoTime}
                        onChange={setEditDemoTime}
                        placeholder="--:--"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-time-zone">Student Time Zone</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select value={editStudentTimeZone} onValueChange={setEditStudentTimeZone}>
                      <SelectTrigger id="edit-time-zone">
                        <SelectValue placeholder="Select time zone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GMT">GMT (UK)</SelectItem>
                        <SelectItem value="EST">EST (US EAST)</SelectItem>
                        <SelectItem value="PST">PST (US WEST)</SelectItem>
                        <SelectItem value="IST">IST (India)</SelectItem>
                        <SelectItem value="GST">GST (UAE)</SelectItem>
                        <SelectItem value="AEST">AEST (Australia)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-preferred-topic">Preferred Topic for Demo Session</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Input
                      id="edit-preferred-topic"
                      value={editPreferredTopic}
                      onChange={(e) => setEditPreferredTopic(e.target.value)}
                      placeholder="Enter preferred topic"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-conversation">Conversation with Parents</Label>
                  {isLoadingDemoDetails ? (
                    <Skeleton className="h-24 w-full" />
                  ) : (
                    <Textarea
                      id="edit-conversation"
                      value={editConversationWithParents}
                      onChange={(e) => setEditConversationWithParents(e.target.value)}
                      placeholder="Enter conversation details with parents"
                      className="min-h-[100px]"
                    />
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              disabled={isEditSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={isEditSubmitting || isLoadingDemoDetails || !editStudentName || !editDemoDate || !editDemoTime}
              className="bg-black hover:bg-black/90"
            >
              {isEditSubmitting ? (
                <>
                  <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Demo"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog
        open={isViewDetailsDialogOpen}
        onOpenChange={(open) => {
          setIsViewDetailsDialogOpen(open)
          if (!open) {
            setViewingDemo(null)
            setViewDemoDetails(null)
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Demo Details</DialogTitle>
            <DialogDescription>
              View complete details of the scheduled demo.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="h-[60vh] pr-4">
            {isLoadingViewDetails ? (
              <div className="space-y-4 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : viewDemoDetails && viewingDemo ? (
              <div className="space-y-4 py-4 pr-2">
                {/* Student & Agent Info Card */}
                <Card className="border-blue-200 bg-blue-50/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold text-blue-900">Student Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Student Name:</span>
                        <span className="font-medium">{viewDemoDetails.student_name || viewingDemo.student_name || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Email:</span>
                        <span className="font-medium">{viewingDemo.email || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Phone:</span>
                        <span className="font-medium">{viewingDemo.phone || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Grade:</span>
                        <span className="font-medium">{viewDemoDetails.grade || viewingDemo.grade || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Guardian:</span>
                        <span className="font-medium">{viewDemoDetails.guardian_name || viewingDemo.guardian_name || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Relation:</span>
                        <span className="font-medium">{viewDemoDetails.guardian_relation || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">School:</span>
                        <span className="font-medium">{viewDemoDetails.school || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Country:</span>
                        <span className="font-medium">{viewDemoDetails.country || viewingDemo.country || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">City:</span>
                        <span className="font-medium">{viewDemoDetails.city || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Contact:</span>
                        <span className="font-medium">{viewDemoDetails.student_contact_number || viewDemoDetails.phone || viewingDemo.phone || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">WhatsApp:</span>
                        <span className="font-medium">{viewDemoDetails.is_whatsapp || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-blue-100 pb-1">
                        <span className="text-muted-foreground">Agent:</span>
                        <span className="font-medium">{viewDemoDetails.agent_name || viewingDemo.agent_name || "-"}</span>
                      </div>
                    </div>
                    {viewDemoDetails.previous_class_feedback && (
                      <div className="mt-3 pt-3 border-t border-blue-200">
                        <p className="text-xs text-muted-foreground mb-1">Previous Class Feedback</p>
                        <p className="text-sm p-2 bg-blue-100/50 rounded border border-blue-200">{viewDemoDetails.previous_class_feedback}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Demo Schedule Card */}
                <Card className="border-green-200 bg-green-50/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold text-green-900">Demo Schedule</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Subject:</span>
                        <span className="font-medium">{viewDemoDetails.demo_session_subject || viewingDemo.demo_session_subject || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Preferred Topic:</span>
                        <span className="font-medium">{viewDemoDetails.preferred_topic || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Demo Date:</span>
                        <span className="font-medium">{viewingDemo.demo_date ? formatDate(viewingDemo.demo_date) : "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Demo Time:</span>
                        <span className="font-medium">{viewingDemo.demo_time ? formatTime(viewingDemo.demo_time) : "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Time Zone:</span>
                        <span className="font-medium">{viewDemoDetails.student_time_zone || viewingDemo.student_time_zone || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Demo Teacher:</span>
                        <span className="font-medium">{viewingDemo.demo_teacher_name || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1">
                        <span className="text-muted-foreground">Teacher Phone:</span>
                        <span className="font-medium">{viewingDemo.demo_teacher_phone || "-"}</span>
                      </div>
                      <div className="flex justify-between border-b border-green-100 pb-1 col-span-2">
                        <span className="text-muted-foreground">Meeting Link:</span>
                        <span className="font-medium">
                          {viewDemoDetails.meeting_link ? (
                            <a href={viewDemoDetails.meeting_link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                              Open Meeting
                            </a>
                          ) : "-"}
                        </span>
                      </div>
                    </div>
                    {viewDemoDetails.conversation_with_parents && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <p className="text-xs text-muted-foreground mb-1">Conversation with Parents</p>
                        <p className="text-sm p-2 bg-green-100/50 rounded border border-green-200">{viewDemoDetails.conversation_with_parents}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Confirmation History Card */}
                {viewDemoDetails.api_logs && viewDemoDetails.api_logs.length > 0 && (
                  <Card className="border-purple-200 bg-purple-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold text-purple-900">Confirmation History</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {viewDemoDetails.api_logs.map((log: any, idx: number) => (
                          <div key={idx} className="p-3 bg-white rounded-md border border-purple-200">
                            <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                              <div className="flex justify-between border-b border-purple-100 pb-1">
                                <span className="text-muted-foreground">Confirmed At:</span>
                                <span className="font-medium text-xs">{log.confirmed_at ? new Date(log.confirmed_at).toLocaleString() : "-"}</span>
                              </div>
                              <div className="flex justify-between border-b border-purple-100 pb-1">
                                <span className="text-muted-foreground">Confirmed By:</span>
                                <span className="font-medium">{log.confirmed_by_name || "-"}</span>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">Student Message</p>
                                <Badge 
                                  variant={log.student_message?.status === "success" ? "default" : "destructive"}
                                  className={log.student_message?.status === "success" ? "bg-green-500" : ""}
                                >
                                  {log.student_message?.status || "unknown"}
                                </Badge>
                                {log.student_message?.error && (
                                  <p className="text-xs text-red-600 mt-1">{log.student_message.error}</p>
                                )}
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">Teacher Message</p>
                                <Badge 
                                  variant={log.teacher_message?.status === "success" ? "default" : "destructive"}
                                  className={log.teacher_message?.status === "success" ? "bg-green-500" : ""}
                                >
                                  {log.teacher_message?.status || "unknown"}
                                </Badge>
                                {log.teacher_message?.error && (
                                  <p className="text-xs text-red-600 mt-1">{log.teacher_message.error}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : null}
          </ScrollArea>

          <DialogFooter className="pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setIsViewDetailsDialogOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

