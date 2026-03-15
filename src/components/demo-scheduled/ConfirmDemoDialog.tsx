"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconCalendar, IconX, IconClock } from "@tabler/icons-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { fetchSimplifiedTeachers, type SimplifiedTeacher } from "@/services/teacherService"
import { confirmDemo, type DemoScheduled } from "@/services/leadsService"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// Timezone offset mapping (offset from UTC in minutes)
// Positive = ahead of UTC, Negative = behind UTC
const TIMEZONE_OFFSETS: Record<string, number> = {
  GMT: 0,       // UTC+0
  EST: -300,    // UTC-5
  PST: -480,    // UTC-8
  IST: 330,     // UTC+5:30
  GST: 240,     // UTC+4
  AEST: 600,    // UTC+10
}

// Map timezone abbreviations to IANA timezone names
const TIMEZONE_IANA: Record<string, string> = {
  GMT: "Europe/London",
  EST: "America/New_York",
  PST: "America/Los_Angeles",
  IST: "Asia/Kolkata",
  GST: "Asia/Dubai",
  AEST: "Australia/Sydney",
}

// Format time to 12-hour with AM/PM
function formatTimeTo12Hour(time24: string): string {
  if (!time24 || !time24.includes(":")) return ""
  try {
    const [hours, minutes] = time24.split(":").map(Number)
    const period = hours >= 12 ? "PM" : "AM"
    const displayHours = hours % 12 || 12
    return `${displayHours}:${minutes.toString().padStart(2, "0")} ${period}`
  } catch {
    return time24
  }
}

// Convert time directly from student timezone to IST (teacher timezone)
// This avoids JavaScript Date timezone issues by doing pure math
function convertToIST(
  date: Date | undefined,
  time24: string,
  fromTimezone: string
): { date: Date | undefined; time: string } {
  if (!date || !time24 || !fromTimezone) {
    return { date: undefined, time: "" }
  }

  try {
    const fromOffset = TIMEZONE_OFFSETS[fromTimezone] ?? 0
    const toOffset = TIMEZONE_OFFSETS["IST"] // IST = 330 minutes (UTC+5:30)

    // Calculate the difference: how many minutes to add to convert from student TZ to IST
    // Formula: To go from TZ1 to TZ2, add (TZ2_offset - TZ1_offset)
    // Example: AEST (UTC+10) to IST (UTC+5:30)
    // AEST 4:00 AM = UTC 6:00 PM (prev day) = IST 11:30 PM (prev day)
    // offsetDiff = 330 - 600 = -270 minutes = -4.5 hours
    const offsetDiff = toOffset - fromOffset

    // Parse the time
    const [hours, minutes] = time24.split(":").map(Number)

    // Convert time to total minutes from midnight
    let totalMinutes = hours * 60 + minutes

    // Add the offset difference
    totalMinutes += offsetDiff

    // Calculate day offset (how many days to add/subtract)
    let dayOffset = 0
    while (totalMinutes < 0) {
      totalMinutes += 24 * 60 // Add 24 hours
      dayOffset -= 1 // Go back one day
    }
    while (totalMinutes >= 24 * 60) {
      totalMinutes -= 24 * 60 // Subtract 24 hours
      dayOffset += 1 // Go forward one day
    }

    // Calculate new hours and minutes
    const newHours = Math.floor(totalMinutes / 60)
    const newMinutes = totalMinutes % 60

    // Create new date with day offset
    const newDate = new Date(date)
    newDate.setDate(newDate.getDate() + dayOffset)

    // Format the time
    const newTime = `${newHours.toString().padStart(2, "0")}:${newMinutes.toString().padStart(2, "0")}`

    return { date: newDate, time: newTime }
  } catch {
    return { date: undefined, time: "" }
  }
}

type ConfirmDemoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  demo: DemoScheduled | null
  onSuccess: () => void
}

async function postToN8n(payload: any) {
  const response = await fetch("https://n8n.supersheldon.com/webhook/demo-schedule", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error("Failed to sync with n8n")
  }

  // FIX: Read as text first to prevent JSON parsing errors on empty responses
  const text = await response.text()
  try {
    return text ? JSON.parse(text) : { success: true }
  } catch (e) {
    // If it's not valid JSON but the request succeeded, just return the text safely
    return { success: true, message: text }
  }
}

export function ConfirmDemoDialog({
  open,
  onOpenChange,
  demo,
  onSuccess,
}: ConfirmDemoDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Teacher selection state
  const [selectedTeacher, setSelectedTeacher] = React.useState<string>("")
  const [selectedTeacherName, setSelectedTeacherName] = React.useState<string>("")
  const [teacherSearch, setTeacherSearch] = React.useState("")
  const [teacherSearchDebounced, setTeacherSearchDebounced] = React.useState("")
  const [teachers, setTeachers] = React.useState<SimplifiedTeacher[]>([])
  const [isLoadingTeachers, setIsLoadingTeachers] = React.useState(false)
  const [isLoadingMoreTeachers, setIsLoadingMoreTeachers] = React.useState(false)
  const [teacherPage, setTeacherPage] = React.useState(1)
  const [hasMoreTeachers, setHasMoreTeachers] = React.useState(true)
  const [isTeacherPopoverOpen, setIsTeacherPopoverOpen] = React.useState(false)

  // Form state
  const [meetLink, setMeetLink] = React.useState("")

  // Student Demo Schedule
  const [studentDate, setStudentDate] = React.useState<Date | undefined>(undefined)
  const [studentTime, setStudentTime] = React.useState<string>("")
  const [studentTimeZone, setStudentTimeZone] = React.useState<string>("")

  // Teacher Demo Schedule (IST by default)
  const [teacherDate, setTeacherDate] = React.useState<Date | undefined>(undefined)
  const [teacherTime, setTeacherTime] = React.useState<string>("")
  const teacherTimeZone = "IST" // Fixed to IST

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  // Auto-calculate teacher IST time when student time/timezone changes
  React.useEffect(() => {
    if (studentDate && studentTime && studentTimeZone) {
      const converted = convertToIST(studentDate, studentTime, studentTimeZone)
      setTeacherDate(converted.date)
      setTeacherTime(converted.time)
    } else {
      setTeacherDate(undefined)
      setTeacherTime("")
    }
  }, [studentDate, studentTime, studentTimeZone])

  // Reset form when dialog opens with new demo
  React.useEffect(() => {
    if (open && demo) {
      const initialDate = demo.demo_date ? new Date(demo.demo_date) : undefined
      const initialTime = demo.demo_time || ""
      const initialTimeZone = demo.student_time_zone || "GMT"

      setStudentDate(initialDate)
      setStudentTime(initialTime)
      setStudentTimeZone(initialTimeZone)
      setMeetLink("")
      setSelectedTeacher("")
      setSelectedTeacherName("")
      setTeacherSearch("")
    }
  }, [open, demo])

  // Reset all state when dialog closes
  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen)
    if (!newOpen) {
      setSelectedTeacher("")
      setSelectedTeacherName("")
      setTeacherSearch("")
      setMeetLink("")
      setStudentDate(undefined)
      setStudentTime("")
      setStudentTimeZone("")
      setTeacherDate(undefined)
      setTeacherTime("")
      setTeachers([])
      setIsTeacherPopoverOpen(false)
    }
  }

  // Debounce search input
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      setTeacherSearchDebounced(teacherSearch)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [teacherSearch])

  // Load more teachers on scroll
  const loadMoreTeachers = React.useCallback(async () => {
    if (isLoadingMoreTeachers || !hasMoreTeachers || !isTeacherPopoverOpen) return

    try {
      setIsLoadingMoreTeachers(true)
      const nextPage = teacherPage + 1
      const response = await fetchSimplifiedTeachers(token, tokenType, {
        page: nextPage,
        limit: 100,
        search: teacherSearchDebounced.trim() || undefined,
      })
      setTeachers((prev) => {
        const existingIds = new Set(prev.map((t) => t._id))
        const newTeachers = (response.data ?? []).filter(
          (t) => !existingIds.has(t._id)
        )
        return [...prev, ...newTeachers]
      })
      setHasMoreTeachers(response.pagination?.has_next ?? false)
      setTeacherPage(nextPage)
    } catch (err) {
      console.error("Failed to load more teachers:", err)
      setHasMoreTeachers(false)
    } finally {
      setIsLoadingMoreTeachers(false)
    }
  }, [isLoadingMoreTeachers, hasMoreTeachers, isTeacherPopoverOpen, teacherPage, teacherSearchDebounced, token, tokenType])

  // Load teachers when popover opens or search changes
  React.useEffect(() => {
    if (!isTeacherPopoverOpen) return

    setTeacherPage(1)
    setTeachers([])
    setHasMoreTeachers(true)

    const loadTeachers = async () => {
      try {
        setIsLoadingTeachers(true)
        const response = await fetchSimplifiedTeachers(token, tokenType, {
          page: 1,
          limit: 25,
          search: teacherSearchDebounced.trim() || undefined,
        })
        const uniqueTeachers = Array.from(
          new Map((response.data ?? []).map((t) => [t._id, t])).values()
        )
        setTeachers(uniqueTeachers)
        setHasMoreTeachers(response.pagination?.has_next ?? false)
      } catch (err) {
        console.error("Failed to load teachers:", err)
        setTeachers([])
        setHasMoreTeachers(false)
      } finally {
        setIsLoadingTeachers(false)
      }
    }

    void loadTeachers()
  }, [isTeacherPopoverOpen, teacherSearchDebounced, token, tokenType])

  // Attach scroll listener when teacher popover is open
  React.useEffect(() => {
    if (!isTeacherPopoverOpen) return

    const findScrollableElement = () => {
      const popoverContent = document.querySelector('[data-radix-popper-content-wrapper]')
      if (popoverContent) {
        const viewport = popoverContent.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement
        if (viewport) return viewport
      }
      return null
    }

    const attachScrollListener = () => {
      const scrollableElement = findScrollableElement()
      if (scrollableElement) {
        const handleScroll = () => {
          const scrollBottom = scrollableElement.scrollHeight - scrollableElement.scrollTop - scrollableElement.clientHeight
          if (scrollBottom < 100 && hasMoreTeachers && !isLoadingMoreTeachers && !isLoadingTeachers) {
            void loadMoreTeachers()
          }
        }
        scrollableElement.addEventListener("scroll", handleScroll, { passive: true })
        return () => scrollableElement.removeEventListener("scroll", handleScroll)
      }
      return undefined
    }

    let cleanup = attachScrollListener()
    if (!cleanup) {
      const timeoutId1 = setTimeout(() => {
        cleanup = attachScrollListener()
        if (!cleanup) {
          const timeoutId2 = setTimeout(() => {
            cleanup = attachScrollListener()
          }, 300)
          return () => clearTimeout(timeoutId2)
        }
      }, 150)
      return () => {
        clearTimeout(timeoutId1)
        if (cleanup) cleanup()
      }
    }

    return cleanup
  }, [isTeacherPopoverOpen, hasMoreTeachers, isLoadingMoreTeachers, isLoadingTeachers, loadMoreTeachers])

  const handleSubmitAndConfirm = async () => {
    // Check for missing data
    if (!demo || !selectedTeacher || !studentDate || !studentTime || !meetLink || !studentTimeZone) {
      toast.error("Please fill in all required fields")
      return
    }

    if (!teacherDate || !teacherTime) {
      toast.error("Teacher schedule not calculated. Please check student schedule.")
      return
    }

    try {
      setIsSubmitting(true)

      const studentTimeFormatted = formatTimeTo12Hour(studentTime)
      const teacherTimeFormatted = formatTimeTo12Hour(teacherTime)
      const studentTimezoneIANA = TIMEZONE_IANA[studentTimeZone] || studentTimeZone
      const teacherTimezoneIANA = TIMEZONE_IANA[teacherTimeZone] || teacherTimeZone

      // 1. Backend Payload (Strictly what Python backend expects)
      const backendPayload = {
        teacher_id: selectedTeacher,
        meeting_link: meetLink,
        student_demo_date: format(studentDate, "yyyy-MM-dd"),
        student_demo_time: studentTime, 
        student_demo_timezone: studentTimezoneIANA,
        teacher_demo_date: format(teacherDate, "yyyy-MM-dd"),
        teacher_demo_time: teacherTime,
        teacher_demo_timezone: teacherTimezoneIANA
      }

      // 2. N8n Payload (For automation)
      const n8nPayload = {
        lead_id: demo._id,
        agent_name: demo.agent_name,
        student_name: demo.student_name,
        student_email: demo.email,
        phone: `${demo.phone}`,
        grade: demo.grade,
        school: demo.school,
        country: demo.country,
        city: demo.city,
        guardian_name: demo.guardian_name,
        guardian_relation: demo.guardian_relation,
        is_whatsapp: demo.is_whatsapp,
        demo_date: format(studentDate, "yyyy-MM-dd"),
        demo_time: studentTime,
        subject: demo.demo_session_subject,
        time_zone: studentTimezoneIANA,
        preferred_topic: demo.preferred_topic,
        conversation_with_parents: demo.conversation_with_parents,
        teacher_demo_date: format(teacherDate, "yyyy-MM-dd"),
        teacher_demo_time: teacherTimeFormatted,
        teacher_demo_timezone: teacherTimezoneIANA,
        meeting_link: meetLink,
        teacher_name: selectedTeacherName
      }

      console.log("🔵 [handleSubmitAndConfirm] Submitting to Backend & N8n...")

      // --- 3. EXECUTE BOTH IN PARALLEL ---
      await Promise.all([
        confirmDemo(demo._id, backendPayload, token, tokenType), 
        postToN8n(n8nPayload)
      ])

      toast.success("Demo confirmed successfully!")
      onSuccess() 
      handleOpenChange(false)

    } catch (err) {
      console.error("Error confirming demo:", err)
      const message = err instanceof Error ? err.message : "Failed to confirm demo."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Confirm Demo</DialogTitle>
          <DialogDescription>
            Select a teacher and provide demo details to confirm this demo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {/* Student Info */}
          {demo && (
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <div className="text-sm font-semibold">Student Information</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Name:</span> {demo.student_name}
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span> {demo.email}
                </div>
                <div>
                  <span className="text-muted-foreground">Phone:</span> {demo.phone}
                </div>
                <div>
                  <span className="text-muted-foreground">Grade:</span> {demo.grade}
                </div>
              </div>
            </div>
          )}

          {/* Teacher Selection */}
          <div className="space-y-2">
            <Label htmlFor="teacher">Select Teacher *</Label>
            <Popover open={isTeacherPopoverOpen} onOpenChange={setIsTeacherPopoverOpen}>
              <PopoverTrigger asChild>
                <div className="relative">
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={isTeacherPopoverOpen}
                    className={cn(
                      "w-full justify-start text-left font-normal pr-8 hover:scale-100",
                      !selectedTeacherName && "text-muted-foreground"
                    )}
                  >
                    {selectedTeacherName || "Search and select a teacher..."}
                  </Button>
                  {selectedTeacherName && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedTeacher("")
                        setSelectedTeacherName("")
                        setTeacherSearch("")
                      }}
                    >
                      <IconX className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-[45rem] p-0" align="start">
                {/* Search input inside popover - not controlled by parent render */}
                <div className="p-2 border-b">
                  <Input
                    key={`teacher-search-${isTeacherPopoverOpen}`}
                    placeholder="Type to search teachers..."
                    defaultValue=""
                    onChange={(e) => {
                      setTeacherSearch(e.target.value)
                    }}
                    className="w-full"
                    autoFocus
                  />
                </div>
                <ScrollArea className="h-[250px]">
                  {isLoadingTeachers && teachers.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        <span>Loading teachers...</span>
                      </div>
                    </div>
                  ) : teachers.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No teachers found
                    </div>
                  ) : (
                    <div className="p-1">
                      {teachers.map((teacher) => (
                        <div
                          key={teacher._id}
                          className={cn(
                            "flex flex-col p-2 rounded cursor-pointer hover:bg-muted",
                            selectedTeacher === teacher._id && "bg-muted"
                          )}
                          onClick={() => {
                            setSelectedTeacher(teacher._id)
                            setSelectedTeacherName(teacher.teacher_name)
                            setTeacherSearch("")
                            setIsTeacherPopoverOpen(false)
                          }}
                        >
                          <span className="font-medium">{teacher.teacher_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {teacher.teacher_id} • {teacher.mobile_number}
                          </span>
                        </div>
                      ))}
                      {isLoadingMoreTeachers && (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                          <div className="flex items-center justify-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            <span>Loading more teachers...</span>
                          </div>
                        </div>
                      )}
                      {!hasMoreTeachers && teachers.length > 0 && (
                        <div className="p-2 text-center text-xs text-muted-foreground">
                          No more teachers to load
                        </div>
                      )}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>
          </div>

          {/* Google Meet Link */}
          <div className="space-y-2">
            <Label htmlFor="meet-link">Google Meet Link *</Label>
            <Input
              id="meet-link"
              placeholder="https://meet.google.com/xxx-xxxx-xxx"
              value={meetLink}
              onChange={(e) => setMeetLink(e.target.value)}
            />
          </div>

          {/* Demo Schedule - Two Column Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Student Schedule */}
            <Card className="border-blue-200 bg-blue-50/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-blue-700">
                  <IconClock className="h-4 w-4" />
                  Student Schedule
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Student Time Zone */}
                <div className="space-y-2">
                  <Label htmlFor="student-time-zone" className="text-sm">Time Zone *</Label>
                  <Select value={studentTimeZone} onValueChange={setStudentTimeZone}>
                    <SelectTrigger id="student-time-zone">
                      <SelectValue placeholder="Select time zone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GMT">GMT (UK) - UTC+0</SelectItem>
                      <SelectItem value="EST">EST (US East) - UTC-5</SelectItem>
                      <SelectItem value="PST">PST (US West) - UTC-8</SelectItem>
                      <SelectItem value="IST">IST (India) - UTC+5:30</SelectItem>
                      <SelectItem value="GST">GST (UAE) - UTC+4</SelectItem>
                      <SelectItem value="AEST">AEST (Australia) - UTC+10</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Student Date */}
                <div className="space-y-2">
                  <Label className="text-sm">Demo Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !studentDate && "text-muted-foreground"
                        )}
                      >
                        {studentDate ? (
                          format(studentDate, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={studentDate}
                        onSelect={setStudentDate}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Student Time */}
                <div className="space-y-2">
                  <Label htmlFor="student-time" className="text-sm">Demo Time *</Label>
                  <TimePicker
                    value={studentTime}
                    onChange={setStudentTime}
                    placeholder="--:--"
                  />
                  {studentTime && (
                    <p className="text-xs text-blue-600 font-medium">
                      {formatTimeTo12Hour(studentTime)}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Teacher Schedule (IST - Auto Calculated) */}
            <Card className="border-green-200 bg-green-50/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-green-700">
                  <IconClock className="h-4 w-4" />
                  Teacher Schedule (IST)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Teacher Time Zone (Fixed to IST) */}
                <div className="space-y-2">
                  <Label className="text-sm">Time Zone</Label>
                  <div className="h-10 px-3 py-2 bg-green-100 rounded-md border border-green-200 flex items-center">
                    <span className="text-sm font-medium text-green-800">IST (India) - UTC+5:30</span>
                  </div>
                </div>

                {/* Teacher Date (Auto Calculated) */}
                <div className="space-y-2">
                  <Label className="text-sm">Demo Date</Label>
                  <div className={cn(
                    "h-10 px-3 py-2 rounded-md border flex items-center",
                    teacherDate ? "bg-green-100 border-green-200" : "bg-gray-100 border-gray-200"
                  )}>
                    {teacherDate ? (
                      <span className="text-sm font-medium text-green-800">
                        {format(teacherDate, "PPP")}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Auto-calculated</span>
                    )}
                  </div>
                </div>

                {/* Teacher Time (Auto Calculated) */}
                <div className="space-y-2">
                  <Label className="text-sm">Demo Time</Label>
                  <div className={cn(
                    "h-10 px-3 py-2 rounded-md border flex items-center",
                    teacherTime ? "bg-green-100 border-green-200" : "bg-gray-100 border-gray-200"
                  )}>
                    {teacherTime ? (
                      <span className="text-sm font-medium text-green-800">
                        {teacherTime}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Auto-calculated</span>
                    )}
                  </div>
                  {teacherTime && (
                    <p className="text-xs text-green-600 font-medium">
                      {formatTimeTo12Hour(teacherTime)}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conversion Info */}
          {studentDate && studentTime && studentTimeZone && teacherTime && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <span className="font-semibold">Time Conversion:</span>{" "}
                {format(studentDate, "MMM d, yyyy")} at {formatTimeTo12Hour(studentTime)} ({studentTimeZone})
                {" → "}
                {teacherDate && format(teacherDate, "MMM d, yyyy")} at {formatTimeTo12Hour(teacherTime)} (IST)
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmitAndConfirm}
            disabled={isSubmitting || !selectedTeacher || !studentDate || !studentTime || !meetLink || !studentTimeZone}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSubmitting ? "Confirming..." : "Confirm Demo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}