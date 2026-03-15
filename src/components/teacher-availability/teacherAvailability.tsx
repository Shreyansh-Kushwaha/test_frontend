"use client"

import React, { useEffect, useMemo, useState, useRef } from "react"
import { 
  ChevronLeft, ChevronRight, X, Edit2, Trash2, 
  Calendar as CalendarIcon, Clock, User, Plus, 
  Search, Check, BookOpen, Filter
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const HOURS = Array.from({ length: 24 }, (_, i) => i) // 0 to 23
const PIXELS_PER_HOUR = 60 // Height of one hour in px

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

const calculateEndTime = (startTime: string) => {
  if (!startTime) return ""
  const [hours, minutes] = startTime.split(':').map(Number)
  const d = new Date()
  d.setHours(hours)
  d.setMinutes(minutes + 60)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Convert "09:30" -> 570 minutes
const getMinutesFromTime = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number)
    return h * 60 + m
}

const TeacherAvailability = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'month' | 'week'>('month')

  const [admin, setAdmin] = useState(false)
  const [currentUserName, setCurrentUserName] = useState("")

  const [slots, setSlots] = useState<any[]>([])
  const [teachers, setTeachers] = useState<any[]>([])

  const [date, setDate] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [repeat, setRepeat] = useState("Does not repeat")
  const [status, setStatus] = useState("available")
  const [teacherId, setTeacherId] = useState("")
  const [teacherName, setTeacherName] = useState("")

  const [teacherSearch, setTeacherSearch] = useState("")
  const [teacherDropdownOpen, setTeacherDropdownOpen] = useState(false)

  const [logSearch, setLogSearch] = useState("")
  const [logDateFilter, setLogDateFilter] = useState("")
  const [logTimeFilter, setLogTimeFilter] = useState("")

  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [isSlotDetailOpen, setIsSlotDetailOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({ date: "", start_time: "", end_time: "", status: "" })
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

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
    fetchAvailability()
  }, [])

  useEffect(() => {
    if (!admin) return
    const timeoutId = setTimeout(() => fetchTeachers(teacherSearch), 300)
    return () => clearTimeout(timeoutId)
  }, [teacherSearch, admin])

  // Scroll to 8 AM when week view opens
  useEffect(() => {
    if (view === 'week' && scrollRef.current) {
        // Scroll to 8:00 AM (8 * 60px = 480px)
        scrollRef.current.scrollTop = 8 * PIXELS_PER_HOUR
    }
  }, [view])

  const fetchAvailability = async () => {
    try {
      const year = currentDate.getFullYear()
      const month = currentDate.getMonth() + 1
      const res = await fetch(`/api/teacher-availability?limit=1000&year=${year}&month=${month}`, { headers: getAuthHeaders() })
      const data = await res.json()
      if (res.ok) setSlots(data.data || [])
    } catch (err) { console.error(err) }
  }

  const fetchTeachers = async (query = "") => {
    try {
      const res = await fetch(`/api/teachers/simplified?page=1&limit=50&search=${encodeURIComponent(query)}`, { headers: getAuthHeaders() })
      const data = await res.json()
      if (res.ok) setTeachers(data.data || [])
    } catch (err) { console.error(err) }
  }

  const handleNavigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate)
    if (view === 'month') {
        newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1))
    } else {
        newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7))
    }
    setCurrentDate(newDate)
  }

  useEffect(() => { fetchAvailability() }, [currentDate.getMonth()])

  const handleDayClick = (dateStr: string, timeStr = "") => {
    setDate(dateStr)
    setStartTime(timeStr)
    setEndTime(timeStr ? calculateEndTime(timeStr) : "")
    setRepeat("Does not repeat")
    setStatus("available")
    setIsCreateDialogOpen(true)
  }

  const handleStartTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value
    setStartTime(time)
    setEndTime(calculateEndTime(time))
  }

  const handleEditStartTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value
    setEditForm(prev => ({ ...prev, start_time: time, end_time: calculateEndTime(time) }))
  }

  const handleSaveAvailability = async () => {
    if (!date || !startTime || !endTime) return
    const payload: any = { date, start_time: startTime, end_time: endTime, duration: "60", repeat_pattern: repeat, status }
    if (admin) {
        if (!teacherId) { alert("Please select a teacher"); return }
        payload.teacher_id = teacherId; payload.teacher_name = teacherName
    }
    try {
      const res = await fetch("/api/teacher-availability", { method: "POST", headers: getAuthHeaders(), body: JSON.stringify(payload) })
      if (res.ok) {
        setIsCreateDialogOpen(false); fetchAvailability()
        setStartTime(""); setEndTime("")
      } else { alert("Failed to create slot") }
    } catch (err) { console.error(err) }
  }

  const handleUpdateSlot = async () => {
    if (!selectedSlot) return
    try {
      const res = await fetch(`/api/teacher-availability/${selectedSlot._id}`, { method: "PUT", headers: getAuthHeaders(), body: JSON.stringify(editForm) })
      if (res.ok) { setIsSlotDetailOpen(false); setIsEditing(false); fetchAvailability() }
    } catch (err) { console.error(err) }
  }

  const handleDeleteSlot = async () => {
    if (!selectedSlot) return
    try {
      const res = await fetch(`/api/teacher-availability/${selectedSlot._id}`, { method: "DELETE", headers: getAuthHeaders() })
      if (res.ok) { setIsSlotDetailOpen(false); fetchAvailability() }
    } catch (err) { console.error(err) }
  }

  const openSlotModal = (slot: any) => {
    setSelectedSlot(slot)
    setEditForm({ date: slot.date, start_time: slot.start_time, end_time: slot.end_time, status: slot.status })
    setIsEditing(false); setIsSlotDetailOpen(true)
  }

  const slotsByDate = useMemo(() => {
    const map: Record<string, any[]> = {}
    slots.forEach((s) => { if (!map[s.date]) map[s.date] = []; map[s.date].push(s) })
    return map
  }, [slots])

  const filteredSessions = useMemo(() => {
    let filtered = [...slots]
    if (admin && logSearch) filtered = filtered.filter(s => s.teacher_name?.toLowerCase().includes(logSearch.toLowerCase()))
    if (logDateFilter) filtered = filtered.filter(s => s.date === logDateFilter)
    if (logTimeFilter) filtered = filtered.filter(s => s.start_time.startsWith(logTimeFilter))
    return filtered.sort((a, b) => new Date(`${a.date}T${a.start_time}`).getTime() - new Date(`${b.date}T${b.start_time}`).getTime())
  }, [slots, logSearch, logDateFilter, logTimeFilter, admin])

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
          <h1 className="text-3xl font-bold tracking-tight">Availability Calendar</h1>
          <p className="text-muted-foreground mt-2">Manage your teaching schedule and availability.</p>
        </div>
        <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
                <Badge variant="secondary" className="px-4 py-1 text-sm bg-blue-100 text-blue-700 hover:bg-blue-100">
                    Role: {admin ? "Admin" : "Teacher"}
                </Badge>
                <Button onClick={() => { setDate(formatDateStr(new Date())); setIsCreateDialogOpen(true) }} className="gap-2 bg-black hover:bg-gray-800 text-white">
                    <Plus className="h-4 w-4" /> Add Slot
                </Button>
            </div>
            {currentUserName && <p className="text-xs text-muted-foreground">Logged in as: <span className="font-medium text-foreground">{currentUserName}</span></p>}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="flex items-center gap-4">
             <CardTitle className="text-xl font-semibold">{view === 'month' ? monthMeta.label : weekLabel}</CardTitle>
             <div className="flex bg-muted/50 p-1 rounded-lg">
                <button onClick={() => setView('month')} className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", view === 'month' ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>Month</button>
                <button onClick={() => setView('week')} className={cn("px-3 py-1 text-xs font-medium rounded-md transition-all", view === 'week' ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>Week</button>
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
                            <div key={day} onClick={() => handleDayClick(fullDate)} className={cn("min-h-[8rem] border rounded-lg p-2 transition-colors hover:bg-gray-50 flex flex-col gap-1 cursor-pointer", isToday && "bg-blue-50/50 border-blue-200")}>
                                <div className="flex justify-between items-center mb-1">
                                    <span className={cn("text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full", isToday ? "bg-blue-600 text-white" : "text-gray-700")}>{day}</span>
                                    {daySlots.length > 0 && <span className="text-[10px] text-muted-foreground font-medium">{daySlots.length} slots</span>}
                                </div>
                                <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
                                    {daySlots.map((s) => (
                                        <div key={s._id} onClick={(e) => { e.stopPropagation(); openSlotModal(s) }} style={{ backgroundColor: getTeacherColor(s.teacher_name || "Unknown") }}
                                        className={cn("text-xs px-2 py-1.5 rounded cursor-pointer border truncate transition-all hover:shadow-sm", s.status === 'booked' ? "border-red-400 opacity-80 border-l-4" : "border-transparent border-l-4 border-l-green-500/50")}
                                        >
                                        <div className="font-semibold text-gray-800">{s.start_time}</div>
                                        <div className="text-[10px] text-gray-600 truncate">{s.teacher_name}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
          )}

          {/* WEEK VIEW - TIME GRID */}
          {view === 'week' && (
            <div className="flex flex-col h-[700px] w-full">
                {/* Week Header */}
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

                {/* Week Body (Scrollable) */}
                <div className="flex-1 overflow-y-auto relative" ref={scrollRef}>
                    <div className="flex relative min-h-[1440px]" style={{ height: `${24 * PIXELS_PER_HOUR}px` }}>

                        {/* Time Column (Left) */}
                        <div className="w-14 flex-none border-r bg-white sticky left-0 z-10">
                            {HOURS.map((h) => (
                                <div key={h} className="relative border-b border-gray-100" style={{ height: `${PIXELS_PER_HOUR}px` }}>
                                    <span className="absolute -top-2.5 right-2 text-xs text-muted-foreground bg-white px-1">
                                        {h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Day Columns */}
                        <div className="flex-1 grid grid-cols-7 divide-x">
                            {weekDates.map((d, i) => {
                                const fullDate = formatDateStr(d)
                                const daySlots = slotsByDate[fullDate] || []

                                return (
                                    <div key={i} className="relative bg-white group">
                                        {/* Hour Grid Lines */}
                                        {HOURS.map((h) => (
                                            <div 
                                                key={h} 
                                                className="border-b border-gray-100 box-border hover:bg-gray-50 transition-colors cursor-pointer" 
                                                style={{ height: `${PIXELS_PER_HOUR}px` }}
                                                // Click empty space to create slot
                                                onClick={() => handleDayClick(fullDate, `${String(h).padStart(2, '0')}:00`)}
                                            />
                                        ))}

                                        {/* Render Slots Absolute */}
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
                                                    style={{ 
                                                        top: `${top}px`, 
                                                        height: `${Math.max(height, 24)}px`, // Min height for visibility
                                                        backgroundColor: getTeacherColor(s.teacher_name || "Unknown") 
                                                    }}
                                                    className={cn(
                                                        "absolute inset-x-1 rounded p-1 text-[10px] cursor-pointer shadow-sm border transition-all hover:shadow-md hover:z-20 overflow-hidden",
                                                        s.status === 'booked' ? "border-red-400 opacity-90 border-l-4" : "border-transparent border-l-4 border-l-green-500/50"
                                                    )}
                                                >
                                                    <div className="font-bold text-gray-800 leading-tight">{s.start_time}</div>
                                                    <div className="font-medium text-gray-600 truncate">{s.teacher_name}</div>
                                                </div>
                                            )
                                        })}

                                        {/* Current Time Indicator (if today) */}
                                        {new Date().toDateString() === d.toDateString() && (
                                            <div 
                                                className="absolute w-full border-t-2 border-red-500 z-10 pointer-events-none"
                                                style={{ top: `${(new Date().getHours() * 60 + new Date().getMinutes()) / 60 * PIXELS_PER_HOUR}px` }}
                                            >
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

      {/* Sessions Log Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-xl font-semibold flex items-center gap-2">
              <BookOpen className="h-5 w-5" /> Sessions Log
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {admin && (
                    <div className="relative w-full md:w-48">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search Teacher..." className="pl-8 h-9" value={logSearch} onChange={(e) => setLogSearch(e.target.value)} />
                    </div>
                )}
                <Input type="date" className="w-full md:w-40 h-9" value={logDateFilter} onChange={(e) => setLogDateFilter(e.target.value)} />
                <Input type="time" className="w-full md:w-32 h-9" value={logTimeFilter} onChange={(e) => setLogTimeFilter(e.target.value)} />
                <Button variant="destructive" className="h-9 px-4" onClick={() => { setLogSearch(""); setLogDateFilter(""); setLogTimeFilter("") }}>
                    Reset
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
            <div className="border rounded-lg overflow-x-auto shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-[#1f1f1f] hover:bg-[#1f1f1f]">
                            <TableHead className="text-white w-12">Sr No.</TableHead>
                            <TableHead className="text-white">Date</TableHead>
                            <TableHead className="text-white">Time</TableHead>
                            {admin && <TableHead className="text-white">Teacher</TableHead>}
                            <TableHead className="text-white">Subject</TableHead>
                            <TableHead className="text-white">Status</TableHead>
                            <TableHead className="text-white text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSessions.length === 0 ? (
                            <TableRow><TableCell colSpan={admin ? 7 : 6} className="text-center py-10 text-muted-foreground">No sessions found matching your filters.</TableCell></TableRow>
                        ) : (
                            filteredSessions.map((s, index) => (
                                <TableRow key={s._id} className="hover:bg-gray-100">
                                    <TableCell className="font-medium text-gray-500">{index + 1}</TableCell>
                                    <TableCell className="font-medium"><div className="flex items-center gap-2"><CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />{s.date}</div></TableCell>
                                    <TableCell><div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-muted-foreground" />{s.start_time} - {s.end_time}</div></TableCell>
                                    {admin && (
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: getTeacherColor(s.teacher_name) }}>{s.teacher_name?.charAt(0).toUpperCase()}</div>
                                                <span className="truncate max-w-[150px] font-medium" title={s.teacher_name}>{s.teacher_name}</span>
                                            </div>
                                        </TableCell>
                                    )}
                                    <TableCell className="text-muted-foreground">{s.subject || "General"}</TableCell>
                                    <TableCell><span className={cn("px-2 py-1 rounded text-xs font-semibold uppercase", s.status === 'booked' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700')}>{s.status}</span></TableCell>
                                    <TableCell className="text-right"><Button variant="outline" size="sm" className="h-8" onClick={() => openSlotModal(s)}><Edit2 className="h-3.5 w-3.5 mr-1" /> Manage</Button></TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="mt-4 text-xs text-muted-foreground text-center">Showing {filteredSessions.length} sessions</div>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>Add Availability Slot</DialogTitle><DialogDescription>Create a new time slot.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-4">
            {admin && (
              <div className="grid gap-2 relative">
                <Label>Teacher</Label>
                <div className="relative">
                  <Button type="button" variant="outline" role="combobox" className={cn("w-full justify-between", !teacherName && "text-muted-foreground")} onClick={() => setTeacherDropdownOpen(!teacherDropdownOpen)}>
                    {teacherName || "Select a teacher"} <ChevronRight className={cn("h-4 w-4 shrink-0 opacity-50 rotate-90", teacherDropdownOpen && "-rotate-90")} />
                  </Button>
                  {teacherDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100">
                        <div className="p-2 border-b sticky top-0 bg-white"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search teacher..." className="pl-8 h-9" value={teacherSearch} onChange={(e) => setTeacherSearch(e.target.value)} autoFocus /></div></div>
                        <div className="overflow-y-auto flex-1 p-1">
                            {teachers.length > 0 ? (
                                teachers.map((t) => (
                                    <div key={t._id} className={cn("flex items-center justify-between px-3 py-2 text-sm rounded-sm cursor-pointer hover:bg-slate-100", teacherId === t._id && "bg-slate-100")} onClick={() => { setTeacherId(t._id); setTeacherName(t.teacher_name || t.name); setTeacherDropdownOpen(false) }}>
                                        <span>{t.teacher_name || t.name}</span>{teacherId === t._id && <Check className="h-4 w-4 text-primary" />}
                                    </div>
                                ))
                            ) : (<div className="px-3 py-4 text-center text-sm text-muted-foreground">No teachers found</div>)}
                        </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="grid gap-2"><Label htmlFor="date">Date</Label><Input type="date" id="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label htmlFor="start">Start</Label><div className="relative"><Clock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input type="time" id="start" className="pl-9" value={startTime} onChange={handleStartTimeChange} /></div></div>
              <div className="grid gap-2"><Label htmlFor="end">End</Label><Input type="time" id="end" value={endTime} readOnly className="bg-muted text-muted-foreground" /></div>
            </div>
            <div className="grid gap-2"><Label>Repeat</Label><Select value={repeat} onValueChange={setRepeat}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Does not repeat">Does not repeat</SelectItem><SelectItem value="Daily">Daily</SelectItem><SelectItem value="Weekly (Same day)">Weekly</SelectItem><SelectItem value="Weekdays (Mon-Fri)">Weekdays</SelectItem></SelectContent></Select></div>
            <div className="grid gap-2"><Label>Status</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="available">Available</SelectItem><SelectItem value="booked">Booked</SelectItem></SelectContent></Select></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveAvailability} className="bg-black hover:bg-gray-800 text-white">Save Slot</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isSlotDetailOpen} onOpenChange={setIsSlotDetailOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>{isEditing ? "Edit Availability" : "Slot Details"}</DialogTitle><DialogDescription>{isEditing ? "Update details." : "View details."}</DialogDescription></DialogHeader>
          {selectedSlot && (
            <div className="py-4 space-y-4">
                {isEditing ? (
                     <div className="grid gap-4">
                        <div className="grid gap-2"><Label>Date</Label><Input type="date" value={editForm.date} onChange={(e) => setEditForm({...editForm, date: e.target.value})} /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2"><Label>Start</Label><Input type="time" value={editForm.start_time} onChange={handleEditStartTimeChange} /></div>
                            <div className="grid gap-2"><Label>End</Label><Input type="time" value={editForm.end_time} readOnly className="bg-muted" /></div>
                        </div>
                        <div className="grid gap-2"><Label>Status</Label><Select value={editForm.status} onValueChange={(val) => setEditForm({...editForm, status: val})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="available">Available</SelectItem><SelectItem value="booked">Booked</SelectItem></SelectContent></Select></div>
                     </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><User className="h-5 w-5" /></div>
                            <div><p className="text-xs font-medium text-muted-foreground uppercase">Teacher</p><p className="font-semibold">{selectedSlot.teacher_name || "Unknown"}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 bg-muted/40 rounded-lg"><p className="text-xs font-medium text-muted-foreground uppercase">Date</p><p className="font-medium flex items-center gap-2 mt-1"><CalendarIcon className="h-4 w-4 opacity-50" />{selectedSlot.date}</p></div>
                            <div className="p-3 bg-muted/40 rounded-lg"><p className="text-xs font-medium text-muted-foreground uppercase">Status</p><Badge variant={selectedSlot.status === 'booked' ? "destructive" : "default"} className="mt-1 capitalize">{selectedSlot.status}</Badge></div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                             <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600"><Clock className="h-5 w-5" /></div>
                             <div><p className="text-xs font-medium text-muted-foreground uppercase">Time</p><p className="font-semibold">{selectedSlot.start_time} - {selectedSlot.end_time}</p></div>
                        </div>
                    </div>
                )}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
             {isEditing ? (
                <>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                    <Button onClick={handleUpdateSlot} className="bg-black hover:bg-gray-800 text-white">Save</Button>
                </>
             ) : (
                <>
                    <Button variant="destructive" onClick={handleDeleteSlot} className="gap-2"><Trash2 className="h-4 w-4" /> Delete</Button>
                    <Button onClick={() => setIsEditing(true)} className="gap-2 bg-black hover:bg-gray-800 text-white"><Edit2 className="h-4 w-4" /> Edit</Button>
                </>
             )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TeacherAvailability