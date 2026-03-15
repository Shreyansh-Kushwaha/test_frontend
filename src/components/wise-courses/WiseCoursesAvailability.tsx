"use client"

import React, { useEffect, useMemo, useState, useRef } from "react"
import { 
  ChevronLeft, ChevronRight, X, 
  Calendar as CalendarIcon, Clock, User, 
  Check, BookOpen, ChevronsUpDown, AlertCircle, CheckCircle2
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const HOURS = Array.from({ length: 24 }, (_, i) => i) 
const PIXELS_PER_HOUR = 60 

const TEACHER_COLORS = [
  "#dbeafe", "#dcfce7", "#fef9c3", "#ffedd5", "#fce7f3", 
  "#fae8ff", "#e0e7ff", "#cffafe", "#fee2e2", "#f3f4f6"
]

const getTeacherColor = (name: string) => {
  if (!name) return "#f3f4f6"
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return TEACHER_COLORS[Math.abs(hash) % TEACHER_COLORS.length]
}

const getCookie = (name: string) => {
  if (typeof document === "undefined") return ""
  return document.cookie.split("; ").find((row) => row.startsWith(name + "="))?.split("=")[1]
}

const getAuthHeaders = () => {
  const token = getCookie("auth_token")
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

const isAdminUser = () => typeof document !== "undefined" && document.cookie.includes("auth_is_admin=true")

const formatDateStr = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const getMinutesFromTime = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number)
    return h * 60 + m
}

const getViewDateRange = (currentDate: Date, view: 'month' | 'week') => {
  const start = new Date(currentDate)
  const end = new Date(currentDate)

  if (view === 'month') {
    start.setDate(1) 
    start.setHours(0, 0, 0, 0)
    end.setMonth(end.getMonth() + 1)
    end.setDate(0) 
    end.setHours(23, 59, 59, 999)
  } else {
    const day = start.getDay()
    const diff = start.getDate() - day
    start.setDate(diff)
    start.setHours(0, 0, 0, 0)
    const endWeek = new Date(start)
    endWeek.setDate(start.getDate() + 6)
    endWeek.setHours(23, 59, 59, 999)
    return { startDate: start.toISOString(), endDate: endWeek.toISOString() }
  }
  return { startDate: start.toISOString(), endDate: end.toISOString() }
}

const WiseCoursesAvailability = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'month' | 'week'>('month')
  const [admin, setAdmin] = useState(false)
  const [currentUserName, setCurrentUserName] = useState("")

  const [slots, setSlots] = useState<any[]>([])
  const [availabilitySlots, setAvailabilitySlots] = useState<any[]>([]) 
  const [teachers, setTeachers] = useState<any[]>([])

  // --- FILTERS STATE ---
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("ALL")
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>("All Teachers")
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL")
  const [teacherPopoverOpen, setTeacherPopoverOpen] = useState(false)

  // --- MODAL STATE ---
  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [isSlotDetailOpen, setIsSlotDetailOpen] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setAdmin(isAdminUser())
    const cookieName = getCookie("auth_user_full_name")
    if (cookieName) setCurrentUserName(decodeURIComponent(cookieName))
    else {
        try {
            const localUser = localStorage.getItem("user")
            if (localUser) setCurrentUserName(JSON.parse(localUser).full_name || "Teacher")
        } catch (e) {}
    }
    fetchTeachers()
  }, [])

  // Refetch data when Date, View or Selected Teacher changes
  useEffect(() => { 
    fetchAvailability() 
    if (selectedTeacherId !== "ALL") {
        fetchTeacherWorkingHours(selectedTeacherId)
    } else {
        setAvailabilitySlots([]) 
    }
  }, [currentDate, view, selectedTeacherId])

  useEffect(() => {
    if (view === 'week' && scrollRef.current) {
        scrollRef.current.scrollTop = 8 * PIXELS_PER_HOUR
    }
  }, [view])

  // 1. Fetch Booked Sessions
  const fetchAvailability = async () => {
    try {
      const { startDate, endDate } = getViewDateRange(currentDate, view)
      const res = await fetch(`/api/wise-sessions?startDate=${startDate}&endDate=${endDate}`, { 
        headers: getAuthHeaders() 
      })
      const responseJson = await res.json()

      if (res.ok && responseJson.data && responseJson.data.sessions) {
        const wiseSessions = responseJson.data.sessions.map((session: any) => {
          const dateStr = session.scheduledStartTime.split("T")[0]
          const startTimeStr = new Date(session.scheduledStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
          const endTimeStr = new Date(session.scheduledEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
          const instructorName = session.userId?.name || "Wise Instructor"
          const studentName = session.classId?.name || "Group Class"
          const subjectName = session.classId?.subject || session.title || "Session"

          let derivedStatus = 'booked'; 
          if (session.meetingStatus === 'ENDED') derivedStatus = 'completed';
          else if (session.meetingStatus === 'MISSED') derivedStatus = 'missed';
          else if (session.meetingStatus === 'CANCELLED') derivedStatus = 'cancelled';

          return {
            _id: session._id,
            date: dateStr,
            start_time: startTimeStr,
            end_time: endTimeStr,
            status: derivedStatus, 
            original_status: session.meetingStatus, 
            teacher_name: instructorName,
            teacher_id: session.userId?._id,
            student_name: studentName,
            subject: subjectName,
            original_data: session 
          }
        })
        setSlots(wiseSessions)
      } else {
        setSlots([])
      }
    } catch (err) { console.error(err) }
  }

  // 2. Fetch Teacher Availability (The Green Slots)
  const fetchTeacherWorkingHours = async (teacherId: string) => {
    try {
        // We get the FULL view range to render the UI...
        const { startDate, endDate } = getViewDateRange(currentDate, view)
        
        // ...BUT we create a safe 7-day range for the API call to satisfy the limit.
        const startObj = new Date(startDate);
        const endObj = new Date(startObj);
        endObj.setDate(endObj.getDate() + 6); // Add 6 days (Total 7 days)
        
        const apiStartISO = startObj.toISOString();
        const apiEndISO = endObj.toISOString();

        console.log("🔗 Calling Availability API for:", teacherId);

        // Uses the new route structure from previous fixes
        const res = await fetch(`/api/wise-sessions/teachers/${teacherId}/availability?startTime=${apiStartISO}&endTime=${apiEndISO}`, {
            headers: getAuthHeaders()
        })
        const json = await res.json()

        if (res.ok && json.data?.workingHours?.slots) {
            const workingSlots = json.data.workingHours.slots;
            const generatedSlots: any[] = [];
            
            // Replicate the weekly pattern across the full month view
            const loopStart = new Date(startDate);
            const loopEnd = new Date(endDate);
            const loop = new Date(loopStart);

            while (loop <= loopEnd) {
                const dayName = loop.toLocaleDateString('en-US', { weekday: 'long' }); // "Monday", etc.
                const matchingSlots = workingSlots.filter((ws: any) => ws.day === dayName);

                matchingSlots.forEach((slot: any, index: number) => {
                    generatedSlots.push({
                        _id: `avail-${loop.toISOString()}-${index}`,
                        date: formatDateStr(loop),
                        start_time: slot.startTime,
                        end_time: slot.endTime,
                        status: 'available', // Maps to Green
                        teacher_name: selectedTeacherName, 
                        student_name: "Open Slot",
                        subject: "Available",
                        is_availability: true 
                    });
                });

                const newDate = loop.setDate(loop.getDate() + 1);
                loop.setTime(newDate);
            }
            setAvailabilitySlots(generatedSlots);
        } else {
            console.warn("No working hours slots found or API error");
            setAvailabilitySlots([]);
        }
    } catch (err) {
        console.error("Error fetching availability:", err);
        setAvailabilitySlots([]);
    }
  }

  // --- FIXED FETCH TEACHERS FUNCTION ---
  const fetchTeachers = async (query = "") => {
    try {
      // Calls the new proxy API to get Real Wise IDs
      const res = await fetch(`/api/wise-teachers?search=${encodeURIComponent(query)}`, { headers: getAuthHeaders() })
      const json = await res.json()
      
      if (res.ok && json.data && json.data.teachers) {
        // Map the Wise response to our dropdown format
        // IMPORTANT: We use t.userId._id because that is the ID the Availability API expects
        const validTeachers = json.data.teachers.map((t: any) => ({
            _id: t.userId?._id || t._id, 
            name: t.userId?.name || t.name || "Unknown Teacher",
            teacher_id: t.teacher_id
        }));
        setTeachers(validTeachers)
      } else {
        setTeachers([])
      }
    } catch (err) { console.error(err) }
  }

  // --- FILTER & MERGE LOGIC ---
  const filteredSlots = useMemo(() => {
    // 1. Filter Sessions
    const sessionMatches = slots.filter(slot => {
        const matchesTeacher = selectedTeacherId === "ALL" || 
            (slot.teacher_name && slot.teacher_name.toLowerCase().trim() === selectedTeacherName.toLowerCase().trim());
            
        const matchesStatus = selectedStatus === "ALL" || slot.status === selectedStatus;
        return matchesTeacher && matchesStatus;
    });

    // 2. Filter Availability Slots (Show only if status allows)
    let availMatches: any[] = [];
    if (selectedStatus === "ALL" || selectedStatus === "available") {
        availMatches = availabilitySlots;
    }

    // 3. Combine both arrays
    return [...sessionMatches, ...availMatches];

  }, [slots, availabilitySlots, selectedTeacherId, selectedTeacherName, selectedStatus])

  const slotsByDate = useMemo(() => {
    const map: Record<string, any[]> = {}
    filteredSlots.forEach((s) => { if (!map[s.date]) map[s.date] = []; map[s.date].push(s) })
    return map
  }, [filteredSlots])

  const handleNavigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate)
    if (view === 'month') newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1))
    else newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7))
    setCurrentDate(newDate)
  }

  const openSlotModal = (slot: any) => {
    setSelectedSlot(slot)
    setIsSlotDetailOpen(true)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
        case 'available': return <CheckCircle2 className="h-3 w-3 mr-1 text-green-700" />;
        case 'completed': return <Check className="h-3 w-3 mr-1 text-blue-700" />;
        case 'missed': return <X className="h-3 w-3 mr-1 text-red-700" />;
        case 'cancelled': return <X className="h-3 w-3 mr-1 text-gray-500 opacity-50" />;
        default: return <Clock className="h-3 w-3 mr-1 text-sky-700" />;
    }
  }

  // --- DYNAMIC COLOR CLASSES ---
  const getStatusClass = (status: string) => {
      switch (status) {
          case 'available':
            return "bg-green-100 text-green-800 border-green-300"; // GREEN
          case 'cancelled': 
            return "bg-gray-50 text-gray-500 border-gray-200 line-through opacity-70";
          case 'missed': 
            return "bg-red-50 text-red-700 border-red-200"; 
          case 'completed': 
            return "bg-blue-50 text-blue-700 border-blue-200"; 
          default: // booked/upcoming
            return "bg-sky-50 text-sky-700 border-sky-200"; 
      }
  }

  const getTableRowClass = (status: string) => {
      switch (status) {
          case 'available': return "bg-green-50/50 hover:bg-green-100";
          case 'cancelled': return "bg-gray-50/50 hover:bg-gray-100";
          case 'missed': return "bg-red-50/30 hover:bg-red-50/50";
          case 'completed': return "bg-blue-50/30 hover:bg-blue-50/50";
          default: return "hover:bg-sky-50/30";
      }
  }

  const monthMeta = useMemo(() => {
    const y = currentDate.getFullYear(), m = currentDate.getMonth()
    return { firstDay: new Date(y, m, 1).getDay(), totalDays: new Date(y, m + 1, 0).getDate(), label: new Date(y, m).toLocaleString("default", { month: "long", year: "numeric" }) }
  }, [currentDate])

  const weekDates = useMemo(() => {
    const startOfWeek = new Date(currentDate)
    const day = startOfWeek.getDay()
    const diff = startOfWeek.getDate() - day
    startOfWeek.setDate(diff)
    const dates = []
    for(let i=0; i<7; i++) {
        const d = new Date(startOfWeek)
        d.setDate(startOfWeek.getDate() + i)
        dates.push(d)
    }
    return dates
  }, [currentDate])

  const weekLabel = `${weekDates[0].toLocaleDateString('default', {month: 'short', day: 'numeric'})} - ${weekDates[6].toLocaleDateString('default', {month: 'short', day: 'numeric', year: 'numeric'})}`

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Wise Courses Availability</h1>
          <p className="text-muted-foreground mt-2">Manage Wise Courses slots and schedules.</p>
        </div>
        <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
                <Badge variant="secondary" className="px-4 py-1 text-sm bg-blue-100 text-blue-700 hover:bg-blue-100">
                    Role: {admin ? "Admin" : "Teacher"}
                </Badge>
            </div>
            {currentUserName && <p className="text-xs text-muted-foreground">Logged in as: <span className="font-medium text-foreground">{currentUserName}</span></p>}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4">
          <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
             <CardTitle className="text-xl font-semibold whitespace-nowrap">{view === 'month' ? monthMeta.label : weekLabel}</CardTitle>
             
             <div className="flex bg-muted/50 p-1 rounded-lg">
                <button onClick={() => setView('month')} className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", view === 'month' ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>Month</button>
                <button onClick={() => setView('week')} className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", view === 'week' ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>Week</button>
             </div>

             <div className="flex items-center gap-2 w-full md:w-auto">
                {/* --- TEACHER FILTER --- */}
                {admin && (
                    <Popover open={teacherPopoverOpen} onOpenChange={setTeacherPopoverOpen}>
                    <PopoverTrigger asChild>
                        <Button variant="outline" role="combobox" aria-expanded={teacherPopoverOpen} className="w-[220px] justify-between h-9 text-sm">
                        <span className="truncate">
                            {selectedTeacherId === "ALL" 
                                ? "All Teachers" 
                                : selectedTeacherName
                            }
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[220px] p-0" align="start">
                        <Command>
                        <CommandInput placeholder="Search teacher..." />
                        <CommandList>
                            <CommandEmpty>No teacher found.</CommandEmpty>
                            <CommandGroup>
                            <CommandItem value="All Teachers" onSelect={() => { 
                                setSelectedTeacherId("ALL"); 
                                setSelectedTeacherName("All Teachers");
                                setTeacherPopoverOpen(false) 
                            }}>
                                <Check className={cn("mr-2 h-4 w-4", selectedTeacherId === "ALL" ? "opacity-100" : "opacity-0")} />
                                All Teachers
                            </CommandItem>
                            {teachers.map((teacher) => {
                                const name = teacher.name; // Use mapped name
                                return (
                                    <CommandItem
                                        key={teacher._id}
                                        value={name}
                                        onSelect={(currentValue) => {
                                            // _id is now the correct Wise ID from our mapping
                                            setSelectedTeacherId(teacher._id) 
                                            setSelectedTeacherName(name)
                                            setTeacherPopoverOpen(false)
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selectedTeacherId === teacher._id ? "opacity-100" : "opacity-0")} />
                                        {name}
                                    </CommandItem>
                                )
                            })}
                            </CommandGroup>
                        </CommandList>
                        </Command>
                    </PopoverContent>
                    </Popover>
                )}

                {/* --- STATUS FILTER --- */}
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-[150px] h-9 text-sm">
                        <SelectValue placeholder="Filter Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">All Statuses</SelectItem>
                        <SelectItem value="available">Available (Green)</SelectItem>
                        <SelectItem value="booked">Scheduled (Blue)</SelectItem>
                        <SelectItem value="completed">Completed (Blue)</SelectItem>
                        <SelectItem value="missed">Missed (Red)</SelectItem>
                        <SelectItem value="cancelled">Cancelled (Gray)</SelectItem>
                    </SelectContent>
                </Select>
             </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => handleNavigate('prev')}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" onClick={() => handleNavigate('next')}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">

          {/* MONTH VIEW */}
          {view === 'month' && (
            <div className="p-6">
                <div className="grid grid-cols-7 mb-4">
                    {days.map((d) => <div key={d} className="text-center text-sm font-medium text-muted-foreground py-2">{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-2">
                    {Array.from({ length: monthMeta.firstDay }).map((_, i) => <div key={`empty-${i}`} className="h-32 bg-gray-50/30 rounded-lg" />)}
                    {Array.from({ length: monthMeta.totalDays }).map((_, i) => {
                        const day = i + 1
                        const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
                        const fullDate = formatDateStr(dateObj)
                        const daySlots = slotsByDate[fullDate] || []
                        const isToday = new Date().toDateString() === dateObj.toDateString()
                        return (
                            <div key={day} className={cn("min-h-[8rem] border rounded-lg p-2 transition-colors hover:bg-gray-50 flex flex-col gap-1", isToday && "bg-blue-50/50 border-blue-200")}>
                                <div className="flex justify-between items-center mb-1">
                                    <span className={cn("text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full", isToday ? "bg-blue-600 text-white" : "text-gray-700")}>{day}</span>
                                    {daySlots.length > 0 && <span className="text-[10px] text-muted-foreground font-medium">{daySlots.length} slots</span>}
                                </div>
                                <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
                                    {daySlots.map((s) => (
                                        <div key={s._id} 
                                            onClick={(e) => { e.stopPropagation(); openSlotModal(s) }} 
                                            className={cn(
                                                "text-xs px-2 py-1.5 rounded cursor-pointer border truncate transition-all hover:shadow-sm flex items-center gap-1", 
                                                getStatusClass(s.status)
                                            )}
                                        >
                                            {getStatusIcon(s.status)}
                                            <div className="flex-1 overflow-hidden">
                                                <div className="font-semibold leading-tight">{s.start_time}</div>
                                                <div className="text-[10px] opacity-90 truncate">{s.teacher_name}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
          )}

          {/* WEEK VIEW */}
          {view === 'week' && (
            <div className="flex flex-col h-[700px] w-full">
                <div className="flex border-b pl-14">
                    {weekDates.map((d, i) => {
                        const isToday = new Date().toDateString() === d.toDateString()
                        return (
                            <div key={i} className={cn("flex-1 py-3 text-center border-l first:border-l-0", isToday && "bg-blue-50/50")}>
                                <div className="text-xs font-medium text-muted-foreground uppercase mb-1">{days[d.getDay()]}</div>
                                <div className={cn("text-xl font-semibold w-8 h-8 flex items-center justify-center rounded-full mx-auto", isToday ? "bg-blue-600 text-white" : "text-gray-900")}>
                                    {d.getDate()}
                                </div>
                            </div>
                        )
                    })}
                </div>
                <div className="flex-1 overflow-y-auto relative" ref={scrollRef}>
                    <div className="flex relative min-h-[1440px]" style={{ height: `${24 * PIXELS_PER_HOUR}px` }}>
                        <div className="w-14 flex-none border-r bg-white sticky left-0 z-10">
                            {HOURS.map((h) => (
                                <div key={h} className="relative border-b border-gray-100" style={{ height: `${PIXELS_PER_HOUR}px` }}>
                                    <span className="absolute -top-2.5 right-2 text-xs text-muted-foreground bg-white px-1">
                                        {h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="flex-1 grid grid-cols-7 divide-x">
                            {weekDates.map((d, i) => {
                                const fullDate = formatDateStr(d)
                                const daySlots = slotsByDate[fullDate] || []
                                return (
                                    <div key={i} className="relative bg-white group">
                                        {HOURS.map((h) => (
                                            <div key={h} className="border-b border-gray-100 box-border hover:bg-gray-50 transition-colors" style={{ height: `${PIXELS_PER_HOUR}px` }} />
                                        ))}
                                        {daySlots.map((s) => {
                                            const startMin = getMinutesFromTime(s.start_time)
                                            const endMin = getMinutesFromTime(s.end_time)
                                            const duration = endMin - startMin
                                            const top = (startMin / 60) * PIXELS_PER_HOUR
                                            const height = (duration / 60) * PIXELS_PER_HOUR
                                            return (
                                                <div
                                                    key={s._id}
                                                    onClick={(e) => { e.stopPropagation(); openSlotModal(s) }}
                                                    style={{ top: `${top}px`, height: `${Math.max(height, 24)}px` }}
                                                    className={cn("absolute inset-x-1 rounded p-1 text-[10px] cursor-pointer shadow-sm border transition-all hover:shadow-md hover:z-20 overflow-hidden flex flex-col justify-start", getStatusClass(s.status))}
                                                >
                                                    <div className="flex items-center gap-1 font-bold leading-tight">
                                                        {getStatusIcon(s.status)}
                                                        <span>{s.start_time}</span>
                                                    </div>
                                                    <div className="font-medium opacity-90 truncate">{s.teacher_name}</div>
                                                </div>
                                            )
                                        })}
                                        {new Date().toDateString() === d.toDateString() && (
                                            <div className="absolute w-full border-t-2 border-red-500 z-10 pointer-events-none" style={{ top: `${(new Date().getHours() * 60 + new Date().getMinutes()) / 60 * PIXELS_PER_HOUR}px` }}>
                                                <div className="absolute -left-1.5 -top-1.5 w-3 h-3 bg-red-500 rounded-full" />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* SESSIONS LOG TABLE */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" /> Sessions Log</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="border rounded-lg overflow-x-auto shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-[#1f1f1f] hover:bg-[#1f1f1f]">
                            <TableHead className="text-white w-12">Sr No.</TableHead>
                            <TableHead className="text-white">Date</TableHead>
                            <TableHead className="text-white">Time</TableHead>
                            <TableHead className="text-white">Student</TableHead> 
                            {admin && <TableHead className="text-white">Teacher</TableHead>}
                            <TableHead className="text-white">Subject</TableHead>
                            <TableHead className="text-white">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSlots.length === 0 ? (
                            <TableRow><TableCell colSpan={7} className="text-center py-4 text-muted-foreground">No sessions found</TableCell></TableRow>
                        ) : (
                            filteredSlots.map((s, index) => (
                                <TableRow key={s._id} className={cn("cursor-pointer transition-colors", getTableRowClass(s.status))} onClick={() => openSlotModal(s)}>
                                    <TableCell className="font-medium text-gray-500">{index + 1}</TableCell>
                                    <TableCell className="font-medium"><div className="flex items-center gap-2"><CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />{s.date}</div></TableCell>
                                    <TableCell><div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-muted-foreground" />{s.start_time} - {s.end_time}</div></TableCell>
                                    <TableCell className="font-medium">{s.student_name}</TableCell>
                                    {admin && (
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: getTeacherColor(s.teacher_name) }}>{s.teacher_name?.charAt(0).toUpperCase()}</div>
                                                <span className="truncate max-w-[150px] font-medium" title={s.teacher_name}>{s.teacher_name}</span>
                                            </div>
                                        </TableCell>
                                    )}
                                    <TableCell className="text-muted-foreground">{s.subject || "General"}</TableCell>
                                    <TableCell>
                                        <span className={cn("px-2 py-1 rounded text-xs font-semibold uppercase flex items-center w-fit gap-1", 
                                            s.status === 'completed' ? 'bg-blue-100 text-blue-700' : 
                                            s.status === 'available' ? 'bg-green-100 text-green-700' :
                                            s.status === 'missed' ? 'bg-red-100 text-red-700' :
                                            s.status === 'cancelled' ? 'bg-gray-100 text-gray-600 line-through' :
                                            'bg-sky-100 text-sky-700'
                                        )}>
                                            {getStatusIcon(s.status)}
                                            {s.status}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="mt-4 text-xs text-muted-foreground text-center">Showing {filteredSlots.length} sessions</div>
        </CardContent>
      </Card>

      {/* SESSION DETAILS DIALOG */}
      <Dialog open={isSlotDetailOpen} onOpenChange={setIsSlotDetailOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>Slot Details</DialogTitle></DialogHeader>
          {selectedSlot && (
            <div className="py-4 space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><User className="h-5 w-5" /></div>
                    <div><p className="text-xs font-medium text-muted-foreground uppercase">Teacher</p><p className="font-semibold">{selectedSlot.teacher_name}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-muted/40 rounded-lg"><p className="text-xs font-medium text-muted-foreground uppercase">Date</p><p className="font-medium flex items-center gap-2 mt-1"><CalendarIcon className="h-4 w-4 opacity-50" />{selectedSlot.date}</p></div>
                    <div className="p-3 bg-muted/40 rounded-lg"><p className="text-xs font-medium text-muted-foreground uppercase">Status</p>
                        <Badge variant="secondary" className={cn("mt-1 capitalize", 
                            selectedSlot.status === 'completed' ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' :
                            selectedSlot.status === 'available' ? 'bg-green-100 text-green-700 hover:bg-green-100' :
                            selectedSlot.status === 'missed' ? 'bg-red-100 text-red-700 hover:bg-red-100' :
                            selectedSlot.status === 'cancelled' ? 'bg-gray-100 text-gray-500 line-through hover:bg-gray-100' :
                            'bg-sky-100 text-sky-700 hover:bg-sky-100'
                        )}>{selectedSlot.status}</Badge>
                    </div>
                </div>
                {/* Student Info in Modal */}
                <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                     <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600"><User className="h-5 w-5" /></div>
                     <div><p className="text-xs font-medium text-muted-foreground uppercase">Student</p><p className="font-semibold">{selectedSlot.student_name}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                     <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600"><Clock className="h-5 w-5" /></div>
                     <div><p className="text-xs font-medium text-muted-foreground uppercase">Time</p><p className="font-semibold">{selectedSlot.start_time} - {selectedSlot.end_time}</p></div>
                </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default WiseCoursesAvailability