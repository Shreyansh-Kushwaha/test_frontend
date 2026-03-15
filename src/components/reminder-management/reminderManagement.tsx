"use client"

import * as React from "react"
import { 
  IconEye, 
  IconMail, 
  IconLoader, 
  IconBrandWhatsapp, 
  IconX 
} from "@tabler/icons-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"
import { API_URL } from "@/config/apiUrl"

// TYPES
interface ApiLog {
  action: string
  recipient: string
  status: string
  sent_at: string
  details?: string
  email?: string
  error?: string | null
  response?: any 
}

interface LogRecord {
  _id: string
  studentName: string
  teacherName?: string
  country: string
  reminderType: string
  createdAt: string 
  api_logs: ApiLog[]
  email?: string
  phone?: string
  grade?: string
  demo_session_subject?: string
  demoDate?: string
  demo_time?: string
  meeting_link?: string
  // NEW FIELDS for Reschedule/Cancel
  reason?: string
  action_by?: string
}

interface FilterState {
  country: string
  reminderType: string
  studentName: string
  teacherName: string
  date: string
}

const DEFAULT_FILTERS: FilterState = {
  country: "ALL",
  reminderType: "ALL",
  studentName: "",
  teacherName: "",
  date: "",
}

export default function ReminderManagement() {
  const [logs, setLogs] = React.useState<LogRecord[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [filterOptions, setFilterOptions] = React.useState<{ countries: string[], types: string[] }>({ countries: [], types: [] })

  const [pagination, setPagination] = React.useState({
    page: 1, limit: 25, totalPages: 1, totalRecords: 0
  })

  const [inputFilters, setInputFilters] = React.useState<FilterState>(DEFAULT_FILTERS)
  const [activeQuery, setActiveQuery] = React.useState<FilterState>(DEFAULT_FILTERS)

  const [selectedRecord, setSelectedRecord] = React.useState<LogRecord | null>(null)
  const [modalType, setModalType] = React.useState<'email' | 'whatsapp' | 'details' | null>(null)

  const getAuthHeaders = () => {
    if (typeof document === "undefined") return {};
    const value = `; ${document.cookie}`;
    const parts = value.split(`; auth_token=`);
    const token = parts.length === 2 ? parts.pop()?.split(';').shift() : null;
    return { "Content-Type": "application/json", "Authorization": token ? `Bearer ${token}` : "" };
  }

  // Fetch Filters
  React.useEffect(() => {
    const fetchOptions = async () => {
      try {
        const res = await fetch(`${API_URL}/reminder/filters`, { headers: getAuthHeaders() as any });
        if (res.ok) {
          const data = await res.json();
          if (data.success) setFilterOptions(data.filters);
        }
      } catch (err) { console.error(err); }
    };
    fetchOptions();
  }, []);

  // Fetch Logs
  const fetchLogs = React.useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams();
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());
      if (activeQuery.country !== "ALL") params.append("country", activeQuery.country);
      if (activeQuery.reminderType !== "ALL") params.append("reminderType", activeQuery.reminderType);
      if (activeQuery.studentName) params.append("studentName", activeQuery.studentName);
      if (activeQuery.teacherName) params.append("teacherName", activeQuery.teacherName);
      if (activeQuery.date) params.append("date", activeQuery.date);

      const res = await fetch(`${API_URL}/reminder/logs?${params.toString()}`, {
        headers: getAuthHeaders() as any
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setLogs(data.data);
        setPagination(prev => ({
          ...prev, totalPages: data.pagination.totalPages, totalRecords: data.pagination.total
        }));
      } else {
        setError(data.message || "Error fetching data");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeQuery, pagination.page, pagination.limit]);

  React.useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Handlers
  const handleApply = () => { setActiveQuery(inputFilters); setPagination(p => ({...p, page: 1})); };
  const handleReset = () => { 
    setInputFilters(DEFAULT_FILTERS); 
    setActiveQuery(DEFAULT_FILTERS); 
    setPagination(p => ({...p, page: 1})); 
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
            <h1 className="text-3xl font-bold">Reminder Management</h1>
            <h5 className="text-xl text-gray-600">{loading ? "Loading..." : `${pagination.totalRecords} Logs`}</h5>
        </div>
        <Input 
            placeholder="Search Student..." 
            value={inputFilters.studentName}
            onChange={(e) => setInputFilters(p => ({...p, studentName: e.target.value}))}
            onKeyDown={(e) => e.key === 'Enter' && handleApply()}
            className="w-64 h-11 bg-white border-gray-300"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={inputFilters.country} onValueChange={(v) => setInputFilters(p => ({...p, country: v}))}>
          <SelectTrigger className="w-48 h-11 bg-white"><SelectValue placeholder="All Countries"/></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Countries</SelectItem>
            {filterOptions.countries.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={inputFilters.reminderType} onValueChange={(v) => setInputFilters(p => ({...p, reminderType: v}))}>
          <SelectTrigger className="w-48 h-11 bg-white"><SelectValue placeholder="All Types"/></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            {filterOptions.types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>

        <Input placeholder="Teacher Name" className="w-48 h-11 bg-white" value={inputFilters.teacherName} onChange={e => setInputFilters(p => ({...p, teacherName: e.target.value}))} />
        <Input type="date" className="w-48 h-11 bg-white" value={inputFilters.date} onChange={e => setInputFilters(p => ({...p, date: e.target.value}))} />
        
        <Select value={String(pagination.limit)} onValueChange={(v) => setPagination(p => ({...p, limit: Number(v), page: 1}))}>
          <SelectTrigger className="w-24 h-11 bg-white"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="25">25</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={handleApply} className="h-11 bg-gray-800 text-white px-6">Apply</Button>
        <Button onClick={handleReset} variant="destructive" className="h-11 px-6">Reset</Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-x-auto shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#1f1f1f] hover:bg-[#1f1f1f]">
              <TableHead className="text-white w-12">Sr No.</TableHead> 
              <TableHead className="text-white">Student</TableHead>
              <TableHead className="text-white">Teacher</TableHead>
              <TableHead className="text-white">Country</TableHead>
              <TableHead className="text-white">Type</TableHead>
              <TableHead className="text-white">Event Date</TableHead>
              <TableHead className="text-white">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
               <TableRow><TableCell colSpan={7} className="text-center py-10"><IconLoader className="animate-spin inline mr-2"/> Loading...</TableCell></TableRow>
            ) : logs.length === 0 ? (
               <TableRow><TableCell colSpan={7} className="text-center py-10">No records found.</TableCell></TableRow>
            ) : (
               logs.map((rec, index) => {
                 const srNo = (pagination.page - 1) * pagination.limit + index + 1;

                 return (
                   <TableRow key={rec._id} className="hover:bg-gray-100">
                     <TableCell className="font-medium text-gray-500">{srNo}</TableCell>
                     <TableCell className="font-medium">{rec.studentName || "N/A"}</TableCell>
                     <TableCell>{rec.teacherName || "-"}</TableCell>
                     <TableCell>{rec.country}</TableCell>
                     <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            rec.reminderType === 'Cancellation' ? 'bg-red-100 text-red-700' :
                            rec.reminderType === 'Reschedule' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'
                        }`}>
                            {rec.reminderType}
                        </span>
                     </TableCell>
                     <TableCell>{new Date(rec.createdAt || Date.now()).toLocaleDateString()} {new Date(rec.createdAt || Date.now()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</TableCell>
                     <TableCell>
                       <div className="flex gap-2">
                         {/* 1. Email Button - ONLY for Demo On Spot */}
                         {rec.reminderType === "Demo On Spot" && (
                           <Button size="sm" variant="outline" className="bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-200" onClick={() => { setSelectedRecord(rec); setModalType('email'); }}>
                             <IconMail className="size-4" />
                           </Button>
                         )}

                         {/* 2. WhatsApp Button - For EVERYONE */}
                         <Button size="sm" variant="outline" className="bg-green-50 hover:bg-green-100 text-green-600 border-green-200" onClick={() => { setSelectedRecord(rec); setModalType('whatsapp'); }}>
                           <IconBrandWhatsapp className="size-4" />
                         </Button>

                         {/* 3. Details Button - For EVERYONE */}
                         <Button size="sm" variant="outline" onClick={() => { setSelectedRecord(rec); setModalType('details'); }}>
                           <IconEye className="size-4" />
                         </Button>
                       </div>
                     </TableCell>
                   </TableRow>
                 )
               })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex justify-end mt-4">
        <Pagination>
          <PaginationContent className="flex items-center gap-2">
            <PaginationItem>
              <PaginationPrevious
                href="#"
                className={`border rounded-md px-3 py-1 text-gray-600 ${pagination.page <= 1 ? "pointer-events-none opacity-50" : ""}`}
                onClick={(e) => { 
                    e.preventDefault(); 
                    if (pagination.page > 1) setPagination(p => ({...p, page: p.page - 1}));
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <span className="px-3 py-1 border rounded-md bg-white">
                {pagination.page} / {pagination.totalPages}
              </span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#"
                className={`border rounded-md px-3 py-1 text-gray-600 ${pagination.page >= pagination.totalPages ? "pointer-events-none opacity-50" : ""}`}
                onClick={(e) => { 
                    e.preventDefault(); 
                    if (pagination.page < pagination.totalPages) setPagination(p => ({...p, page: p.page + 1}));
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      {/* Custom Modal */}
      {selectedRecord && modalType && (
        <CustomModal isOpen={true} onClose={() => setSelectedRecord(null)} title={modalType === 'email' ? 'Email Logs' : modalType === 'whatsapp' ? 'WhatsApp Logs' : 'Details'}>
          <ModalContent record={selectedRecord} type={modalType} />
        </CustomModal>
      )}
    </div>
  )
}

// --- SUB COMPONENTS ---

function CustomModal({ isOpen, onClose, title, children }: any) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
                <div className="flex justify-between p-4 border-b">
                    <h3 className="font-semibold">{title}</h3>
                    <button onClick={onClose}><IconX className="size-5 text-gray-500" /></button>
                </div>
                <div className="p-6 overflow-y-auto">{children}</div>
                <div className="p-4 border-t bg-gray-50 flex justify-end">
                    <Button onClick={onClose} variant="outline">Close</Button>
                </div>
            </div>
        </div>
    )
}

function ModalContent({ record, type }: { record: LogRecord, type: string }) {
    const getStatusColor = (s: string) => s === 'success' || s === 'sent' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';

    if (type === 'email') {
        const logs = record.api_logs?.filter(l => l.action?.includes('email')) || [];
        if (!logs.length) return <div className="text-center text-gray-500">No email logs found.</div>
        return (
            <div className="space-y-3">
                {logs.map((log, i) => (
                    <div key={i} className="border p-3 rounded-lg">
                        <div className="flex justify-between mb-1">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${getStatusColor(log.status)}`}>{log.status}</span>
                            <span className="text-xs text-gray-400">{new Date(log.sent_at).toLocaleString()}</span>
                        </div>
                        <div className="text-sm">To: {log.recipient} ({log.email})</div>
                        {log.error && <div className="text-xs text-red-600 mt-1 bg-red-50 p-1 rounded">Error: {log.error}</div>}
                    </div>
                ))}
            </div>
        )
    }

    if (type === 'whatsapp') {
        // UPDATED FILTER: Include reschedule and cancel actions
        const logs = record.api_logs?.filter(l => 
            l.action?.includes('whatsapp') || 
            l.action === 'whatsapp_reminder' || 
            l.action === 'reschedule_notification' || 
            l.action === 'cancel_notification'
        ) || [];

        if (!logs.length) return <div className="text-center text-gray-500">No WhatsApp logs found.</div>
        return (
            <div className="space-y-3">
                {logs.map((log, i) => (
                    <div key={i} className="border p-3 rounded-lg">
                        <div className="flex justify-between mb-1">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${getStatusColor(log.status)}`}>{log.status}</span>
                            <span className="text-xs text-gray-400">{new Date(log.sent_at).toLocaleString()}</span>
                        </div>
                        <div className="text-sm">To: <span className="capitalize">{log.recipient}</span></div>
                        <div className="text-sm text-gray-600 mt-1">{log.details || "Template Message"}</div>
                        
                        {/* Show error response if exists (often an array in your schema) */}
                        {log.status === 'error' && (
                            <div className="text-xs text-red-600 mt-2 bg-red-50 p-2 rounded">
                                {Array.isArray(log.response) ? log.response[0] : (log.error || "Sending Failed")}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        )
    }

    // UPDATED DETAILS VIEW: Shows Reason and Action By
    return (
        <div className="grid grid-cols-2 gap-4">
            <Detail label="Student" value={record.studentName} />
            <Detail label="Teacher" value={record.teacherName} />
            <Detail label="Country" value={record.country} />
            <Detail label="Type" value={record.reminderType} />
            <Detail label="Phone" value={record.phone} />
            <Detail label="Email" value={record.email} />
            
            {/* Show Reason if it exists (for Cancel/Reschedule) */}
            {record.reason && (
                <div className="col-span-2 bg-yellow-50 p-2 rounded border border-yellow-100">
                    <Detail 
                        label={record.reminderType === 'Cancellation' ? "Cancellation Reason" : "Reschedule Reason"} 
                        value={record.reason} 
                    />
                </div>
            )}

            {/* Show who performed the action */}
            {record.action_by && (
                <Detail label="Action Performed By" value={record.action_by} />
            )}

            <Detail label="Subject" value={record.demo_session_subject} />
            <Detail label="Event Date" value={record.demoDate ? `${record.demoDate} ${record.demo_time || ''}` : '-'} />
            
            {/* Meeting Link */}
            {record.meeting_link && (
                <div className="col-span-2">
                    <div className="text-xs font-bold text-gray-500 uppercase">Meeting Link</div>
                    <a href={record.meeting_link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate block">
                        {record.meeting_link}
                    </a>
                </div>
            )}
        </div>
    )
}

const Detail = ({label, value}: any) => (
    <div>
        <div className="text-xs font-bold text-gray-500 uppercase">{label}</div>
        <div className="text-gray-900 break-words">{value || "-"}</div>
    </div>
)