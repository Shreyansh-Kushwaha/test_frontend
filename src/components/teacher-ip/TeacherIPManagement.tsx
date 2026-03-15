"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { 
  IconSearch, 
  IconMapPin, 
  IconDeviceLaptop, 
  IconDeviceMobile, 
  IconDeviceTablet, 
  IconCalendar,
  IconAlertTriangle,
  IconInfoCircle,
  IconBrowser,
  IconCpu
} from "@tabler/icons-react"
import { Separator } from "@/components/ui/separator"

// --- UI COMPONENTS ---
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogTrigger 
} from "@/components/ui/dialog"

import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationLink,
} from "@/components/ui/pagination"

// --- SERVICES ---
import { fetchTeacherIPs, fetchTeacherLocationHistory, type TeacherIPLog, type TeacherLocationHistory } from "@/services/teacherIpService"

export default function TeacherIPManagement() {
  const [loading, setLoading] = React.useState(true)
  const [logs, setLogs] = React.useState<TeacherIPLog[]>([])
  const [searchText, setSearchText] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [limit] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  
  // Dialog State
  const [selectedLog, setSelectedLog] = React.useState<TeacherIPLog | null>(null)
  const [historyLoading, setHistoryLoading] = React.useState(false)
  const [locationHistory, setLocationHistory] = React.useState<TeacherLocationHistory[]>([])

  // Filters
  const [dateRange, setDateRange] = React.useState<{ from?: Date; to?: Date } | undefined>(undefined)
  const [deviceType, setDeviceType] = React.useState<string>("all")
  const [timezone, setTimezone] = React.useState<string>("all")
  const [locationFilter, setLocationFilter] = React.useState<string>("")

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  // Load Main Data
  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetchTeacherIPs(token, tokenType, {
        page,
        limit,
        search: searchText || undefined,
        start_date: dateRange?.from ? dateRange.from.toISOString() : undefined,
        end_date: dateRange?.to ? dateRange.to.toISOString() : undefined,
        device_type: deviceType !== "all" ? deviceType : undefined,
        timezone: timezone !== "all" ? timezone : undefined,
        location: locationFilter || undefined,
      })
      setLogs(res.data ?? [])
      const p = res.pagination
      if (p) {
        setTotalPages(p.total_pages || 1)
        setHasNext(!!p.has_next)
        setHasPrev(!!p.has_prev)
      } else {
        setTotalPages(1)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, searchText, dateRange, deviceType, timezone, locationFilter])
  
  React.useEffect(() => { void loadData() }, [loadData])
  React.useEffect(() => { setPage(1) }, [searchText, dateRange, deviceType, timezone, locationFilter])

  // Load History when opening Dialog
  const handleViewDetails = async (log: TeacherIPLog) => {
    setSelectedLog(log)
    setHistoryLoading(true)
    setLocationHistory([]) // Reset previous history
    try {
      const history = await fetchTeacherLocationHistory(token, tokenType, log.teacherId)
      setLocationHistory(history)
    } catch (error) {
      console.error("Failed to load history", error)
    } finally {
      setHistoryLoading(false)
    }
  }

  const formatDateTime = (iso?: string) => {
    if (!iso) return "-"
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true
      })
    } catch { return iso }
  }

  const getDeviceIcon = (type?: string, size = 4) => {
    const t = type?.toLowerCase() || ""
    const className = `size-${size}`
    if (t.includes("mobile")) return <IconDeviceMobile className={`${className} text-blue-500`} />
    if (t.includes("tablet")) return <IconDeviceTablet className={`${className} text-purple-500`} />
    return <IconDeviceLaptop className={`${className} text-gray-500`} />
  }

  const getPageNumbers = React.useCallback(() => {
    const pages: Array<number | "ellipsis"> = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
      return pages
    }
    if (page <= 3) return [1, 2, 3, "ellipsis", totalPages]
    if (page >= totalPages - 2) return [1, "ellipsis", totalPages - 2, totalPages - 1, totalPages]
    return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages]
  }, [page, totalPages])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Teacher's IP</h1>
        <p className="text-muted-foreground mt-2">Track teacher device IPs, timezone and location logs.</p>
      </div>

      {/* --- FILTERS SECTION --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-card p-4 rounded-lg border">
        <div className="space-y-2">
          <label className="text-sm font-medium">Date Range</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start text-left font-normal">
                <IconCalendar className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                  dateRange.to ? (
                    <>{dateRange.from.toLocaleDateString()} - {dateRange.to.toLocaleDateString()}</>
                  ) : (
                    dateRange.from.toLocaleDateString()
                  )
                ) : (
                  <span>Pick a date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange as any}
                onSelect={setDateRange as any}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Device Type</label>
          <Select value={deviceType} onValueChange={setDeviceType}>
            <SelectTrigger><SelectValue placeholder="All Devices" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Devices</SelectItem>
              <SelectItem value="Laptop">Laptop</SelectItem>
              <SelectItem value="Mobile">Mobile</SelectItem>
              <SelectItem value="Tablet">Tablet</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
           <label className="text-sm font-medium">Search</label>
           <div className="relative">
            <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search Name, ID or IP..."
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {/* --- TABLE SECTION --- */}
      <div className="rounded-md border shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white hover:bg-black/80">
              <TableHead className="text-white w-[50px]">Sr.No</TableHead>
              <TableHead className="text-white">Teacher Details</TableHead>
              <TableHead className="text-white">Device IP</TableHead>
              <TableHead className="text-white">Device</TableHead>
              <TableHead className="text-white">Timezone</TableHead>
              <TableHead className="text-white">Location</TableHead>
              <TableHead className="text-white">Logged At</TableHead>
              <TableHead className="text-white text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((__, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-24" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  No logs found matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log, index) => (
                <TableRow key={log._id}>
                  <TableCell className="text-sm">{(page - 1) * limit + index + 1}</TableCell>
                  
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{log.teacher_name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{log.teacherId}</span>
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-sm font-mono">{log.device_ip}</TableCell>
                  
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getDeviceIcon(log.device_type)}
                      <div className="flex flex-col">
                         <span className="text-sm">{log.device_brand || "Generic"}</span>
                         <span className="text-xs text-muted-foreground capitalize">{log.device_type}</span>
                      </div>
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-sm">{log.timezone || "-"}</TableCell>
                  
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <IconMapPin className="size-4 text-muted-foreground" />
                      <span className="text-sm">{log.location || "-"}</span>
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-sm">{formatDateTime(log.logged_at)}</TableCell>
                  
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {log.is_suspicious && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center justify-center p-1.5 rounded-full bg-red-50 text-red-600 border border-red-200 cursor-help animate-pulse">
                                <IconAlertTriangle className="size-4" />
                              </div>
                            </TooltipTrigger>
                            <TooltipContent className="bg-red-600 text-white border-red-700">
                              <p>Suspicious: Multiple locations detected</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}

                      {/* --- DIALOG (POPUP) --- */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" onClick={() => handleViewDetails(log)}>View</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Session Details</DialogTitle>
                            <DialogDescription>
                                Detailed device information and login history for <span className="font-semibold text-foreground">{selectedLog?.teacher_name}</span>.
                            </DialogDescription>
                          </DialogHeader>
                          
                          {selectedLog && (
                            <div className="mt-4 space-y-6">
                              {/* --- Session Overview --- */}
                              <div className="bg-muted/40 p-4 rounded-lg border space-y-3">
                                <h3 className="font-semibold text-sm flex items-center gap-2">
                                  <IconInfoCircle className="size-4" /> Current Session
                                </h3>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div className="space-y-1">
                                    <span className="text-muted-foreground text-xs">Operating System</span>
                                    <div className="flex items-center gap-2">
                                      <IconCpu className="size-3.5 text-muted-foreground" />
                                      <span className="font-medium">{selectedLog.os || "-"}</span>
                                    </div>
                                  </div>
                                  <div className="space-y-1">
                                    <span className="text-muted-foreground text-xs">Browser</span>
                                    <div className="flex items-center gap-2">
                                      <IconBrowser className="size-3.5 text-muted-foreground" />
                                      <span className="font-medium">{selectedLog.browser || "-"}</span>
                                    </div>
                                  </div>
                                  <div className="space-y-1">
                                    <span className="text-muted-foreground text-xs">Device Brand</span>
                                    <span className="font-medium block">{selectedLog.device_brand || "-"}</span>
                                  </div>
                                  <div className="space-y-1">
                                    <span className="text-muted-foreground text-xs">Type</span>
                                    <span className="font-medium block capitalize">{selectedLog.device_type}</span>
                                  </div>
                                </div>
                              </div>

                              <Separator />

                              {/* --- Location History --- */}
                              <div>
                                <h3 className="font-semibold text-sm mb-3 flex items-center justify-between">
                                  <span>Unique Location History</span>
                                  {historyLoading && <Skeleton className="h-4 w-16" />}
                                </h3>
                                
                                <div className="rounded-md border">
                                  {historyLoading ? (
                                    <div className="p-4 space-y-2">
                                      <Skeleton className="h-8 w-full" />
                                      <Skeleton className="h-8 w-full" />
                                      <Skeleton className="h-8 w-full" />
                                    </div>
                                  ) : locationHistory.length > 0 ? (
                                    <Table>
                                      <TableHeader>
                                        <TableRow className="bg-muted/50">
                                          <TableHead className="text-xs">Location / IP</TableHead>
                                          {/* REMOVED: Device Details Column */}
                                          <TableHead className="text-xs">Last Seen</TableHead>
                                          <TableHead className="text-xs text-right">Count</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {locationHistory.map((h, i) => (
                                          <TableRow key={i}>
                                            <TableCell className="py-2">
                                              <div className="flex flex-col">
                                                <span className="text-sm font-medium">{h.location}</span>
                                                <span className="text-xs text-muted-foreground font-mono">{h.ip}</span>
                                              </div>
                                            </TableCell>
                                            
                                            {/* REMOVED: Device Details Cell */}
                                            
                                            <TableCell className="text-xs py-2 text-muted-foreground">
                                              {formatDateTime(h.last_seen)}
                                            </TableCell>
                                            <TableCell className="text-right py-2 font-mono text-xs">
                                              <Badge variant="secondary">{h.login_count}</Badge>
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  ) : (
                                    <div className="p-8 text-center text-sm text-muted-foreground">
                                      No history found.
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* --- PAGINATION --- */}
        <div className="mt-4 flex items-center justify-between px-4 pb-4">
          <div className="text-sm text-muted-foreground">Page {page} of {totalPages}</div>
          <div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={!hasPrev}
                    onClick={(e) => { e.preventDefault(); if (hasPrev) setPage((p) => Math.max(1, p - 1)) }}
                    className={!hasPrev ? "pointer-events-none opacity-50" : undefined}
                  />
                </PaginationItem>
                {getPageNumbers().map((p, idx) => (
                  <PaginationItem key={`${p}-${idx}`}>
                    {p === "ellipsis" ? <span className="px-2">...</span> : 
                      <PaginationLink href="#" isActive={p === page} onClick={(e) => { e.preventDefault(); setPage(p as number) }}>{p}</PaginationLink>
                    }
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-disabled={!hasNext}
                    onClick={(e) => { e.preventDefault(); if (hasNext) setPage((p) => Math.min(totalPages, p + 1)) }}
                    className={!hasNext ? "pointer-events-none opacity-50" : undefined}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      </div>
    </div>
  )
}