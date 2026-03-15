const INTERNAL_API_BASE = "/api"

export type UploadLeadResponse = {
  success: boolean
  message: string
  file_url?: string
  source_reference?: string
  summary?: {
    accepted: number
    duplicates: number
    rejected: number
    total_rows: number
  }
  duplicates?: Array<{
    row: number
    reason?: string
  }>
  errors?: Array<{
    row: number
    error: string
  }>
}

export type CSVFile = {
  id: string
  file_url: string
  s3_filename: string
  uploaded_at: string
  country: string
  region: string
  source: string
  source_reference: string
  file_name: string
  total_rows: number
  accepted: number
  duplicates: number
  errors: number
}

export type CSVFilesResponse = {
  success: boolean
  files: CSVFile[]
  count: number
}

export async function uploadLeadsFile(
  data: FormData,
  token: string,
  tokenType = "Bearer"
): Promise<UploadLeadResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/leads/upload`, {
    method: "POST",
    headers: {
      Authorization: `${tokenType} ${token}`,
    },
    body: data,
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to upload leads right now."
    throw new Error(message)
  }

  return payload as UploadLeadResponse
}

export async function getAllCSVFiles(
  token: string,
  tokenType = "Bearer"
): Promise<CSVFilesResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/leads/csv-files`, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to fetch CSV files right now."
    throw new Error(message)
  }

  return payload as CSVFilesResponse
}

// Lead Management
export type LeadManage = {
  _id: string
  leadId: string
  assigned_to: string | null
  student_name: string
  parent_name: string
  email: string
  phone: string
  grade?: string
  country: string
  last_call: string | null
  trial_booked: number
  trial_done: boolean
  enrollments: number
  crm_stage: "New Lead" | "Contacted" | "Demo Booked" | "Follow Up"
  disposition:
    | "None"
    | "DND"
    | "Wrong Number"
    | "RNR-1"
    | "RNR-2"
    | "RNR-3"
    | "RNR-4"
    | "RNR-5"
    | "Ask Later"
  remarks?: string | null
  created_by_name?: string,
  created_at?: string
  updated_at?: string
}

export type LeadManageResponse = {
  success?: boolean
  synced?: { considered: number; inserted: number }
  count: number
  data: LeadManage[]
  statistics?: {
    total_leads: number;
    total_assigned: number;
    total_unassigned: number;
  }
  pagination?: {
    count: number
    has_next: boolean
    has_prev: boolean
    limit: number
    page: number
    total: number
    total_pages: number
  }
}

export async function fetchLeadManagement(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    search?: string
    country?: string
    crm_stage?: string
    trial_booked?: string // e.g. "1,2"
    assigned_by?: string
    created_by?: string
    assigned_to?: string // Added this missing parameter!
  }
): Promise<LeadManageResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.search) search.set("search", params.search)
  if (params?.country) search.set("country", params.country)
  if (params?.crm_stage) search.set("crm_stage", params.crm_stage)
  if (params?.trial_booked) search.set("trial_booked", params.trial_booked)
  if (params?.assigned_by) search.set("assigned_by", params.assigned_by)
  if (params?.created_by) search.set("created_by", params.created_by)
  if (params?.assigned_to) search.set("assigned_to", params.assigned_to) // Added query mapping
  const qs = search.toString()
  const url = `${INTERNAL_API_BASE}/lead-management/${qs ? `?${qs}` : ""}`

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch leads."
    throw new Error(message)
  }
  return payload as LeadManageResponse
}

export async function fetchMyLeads(
  token: string,
  tokenType = "Bearer"
): Promise<LeadManageResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/my-leads`

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch my leads."
    throw new Error(message)
  }
  return payload as LeadManageResponse
}

export async function getLeadById(
  id: string,
  token: string,
  tokenType = "Bearer"
): Promise<{ success: boolean; data: LeadManage }> {
  const response = await fetch(`${INTERNAL_API_BASE}/lead-management/${id}`, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch lead."
    throw new Error(message)
  }
  return payload as { success: boolean; data: LeadManage }
}

export type CreateLeadPayload = {
  email: string
  phone: string
  student_name: string
  parent_name: string
  grade?: string
  country: string
}

export async function createLead(
  body: CreateLeadPayload,
  token: string,
  tokenType = "Bearer"
): Promise<{ success: boolean; data: LeadManage; message?: string }> {
  const response = await fetch(`${INTERNAL_API_BASE}/lead-management/`, {
    method: "POST",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to create lead."
    throw new Error(message)
  }
  return payload as { success: boolean; data: LeadManage; message?: string }
}

export async function updateLeadManagement(
  id: string,
  body: Partial<Pick<LeadManage, "assigned_to" | "crm_stage" | "disposition" | "last_call" | "trial_booked" | "trial_done" | "enrollments" | "remarks">>,
  token: string,
  tokenType = "Bearer"
): Promise<{ success: boolean; data: LeadManage }> {
  const response = await fetch(`${INTERNAL_API_BASE}/lead-management/${id}`, {
    method: "PATCH",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to update lead."
    throw new Error(message)
  }
  return payload as { success: boolean; data: LeadManage }
}

export type AssignLeadsBulkPayload = {
  lead_ids: string[]
  user_id: string
}

export type AssignLeadsBulkResponse = {
  success: boolean
  message?: string
  assigned_count?: number
}

export async function assignLeadsBulk(
  payload: AssignLeadsBulkPayload,
  token: string,
  tokenType = "Bearer"
): Promise<AssignLeadsBulkResponse> {
  // Use the dedicated bulk-assign endpoint (proxied by /api/lead-management/assign)
  const url = `${INTERNAL_API_BASE}/lead-management/assign`
  const requestOptions = {
    method: "POST",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }

  console.log("🔵 [assignLeadsBulk] Request Details:", {
    url,
    method: requestOptions.method,
    headers: {
      ...requestOptions.headers,
      Authorization: `${tokenType} ${token.substring(0, 20)}...`, // Log partial token for security
    },
    payload,
  })

  const response = await fetch(url, requestOptions)

  console.log("🟢 [assignLeadsBulk] Response Details:", {
    status: response.status,
    statusText: response.statusText,
    ok: response.ok,
    headers: Object.fromEntries(response.headers.entries()),
  })

  const responsePayload = await response.json().catch((error) => {
    console.error("🔴 [assignLeadsBulk] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [assignLeadsBulk] Response Payload:", responsePayload)

  if (!response.ok) {
    const message =
      responsePayload?.message ??
      responsePayload?.error ??
      responsePayload?.detail ??
      response.statusText ??
      "Unable to assign leads."

    console.error("🔴 [assignLeadsBulk] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      responsePayload,
    })

    throw new Error(message)
  }

  console.log("✅ [assignLeadsBulk] Success:", responsePayload)
  return responsePayload as AssignLeadsBulkResponse
}

export type DeleteLeadsResponse = {
  success: boolean
  message: string
  deleted_count?: number
}

export async function deleteLeads(
  ids: string[],
  token: string,
  tokenType = "Bearer"
): Promise<DeleteLeadsResponse> {
  // Matches the Python route: @lead_manage_bp.route("/bulk-delete", ...)
  const url = `${INTERNAL_API_BASE}/lead-management/actions/delete-bulk`

  const response = await fetch(url, {
    method: "POST", // Using POST as defined in your backend
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids }), // Matches backend expectation: ids = payload.get("ids", [])
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to delete leads."
    throw new Error(message)
  }

  return payload as DeleteLeadsResponse
}


export type BookDemoPayload = {
  // Only new fields that don't exist in the lead
  agent_name: string
  city: string
  conversation_with_parents: string
  country_code: string
  demo_date: string
  demo_session_subject: string
  demo_time: string
  guardian_name: string
  guardian_relation: string
  is_whatsapp: string
  preferred_topic: string
  previous_class_feedback?: string
  school: string
  student_time_zone: string
  // Note: Excluded fields that already exist in lead:
  // - student_name (already exists)
  // - grade (already exists)
  // - country (already exists)
  // - email (already exists)
  // - phone (already exists)
  // - student_email (duplicate of email)
  // - student_contact_number (duplicate of phone)
}

export type BookDemoResponse = {
  success: boolean
  message?: string
  data?: any
}

export async function bookDemo(
  leadId: string,
  payload: BookDemoPayload,
  token: string,
  tokenType = "Bearer"
): Promise<BookDemoResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/book-demo/${leadId}`

  console.log("🔵 [bookDemo] Request Details:", {
    url,
    leadId,
    payload,
  })

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  const responsePayload = await response.json().catch((error) => {
    console.error("🔴 [bookDemo] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [bookDemo] Response Payload:", responsePayload)

  if (!response.ok) {
    const message =
      responsePayload?.message ??
      responsePayload?.error ??
      responsePayload?.detail ??
      response.statusText ??
      "Unable to book demo."

    console.error("🔴 [bookDemo] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      responsePayload,
    })

    throw new Error(message)
  }

  console.log("✅ [bookDemo] Success:", responsePayload)
  return responsePayload as BookDemoResponse
}

// Demo Management
export type DemoManagement = {
  _id: string
  leadId: string
  student_name: string
  guardian_name?: string
  demo_date: string
  demo_time: string
  is_demo_booked: boolean
  is_demo_scheduled: boolean
  enrollmentStatus: "pending" | "enrolled" | "not_enrolled"
  // Reschedule history fields
  rescheduled_by?: string
  rescheduled_at?: string
  rescheduled_at_time?: string
  reschedule_reason?: string
  previous_demo_date?: string
  previous_demo_time?: string
  // Cancel history fields
  cancelled_by?: string
  cancelled_at?: string
  cancelled_at_time?: string
  cancellation_reason?: string
  cancel_notes?: string
  [key: string]: any // For other fields that might exist
}

export type DemoManagementResponse = {
  success: boolean
  data: DemoManagement[]
  statistics?: {
    total_scheduled: number
    total_confirmed: number
    total_pending_confirmation: number
    total_enrolled: number
    total_pending_enrollment: number
  }
  pagination?: {
    page: number
    limit: number
    total: number
    total_pages: number
    count: number
    has_next: boolean
    has_prev: boolean
  }
}

export type DemoScheduled = {
  _id: string
  student_name: string
  email: string
  phone: string
  is_demo_booked: boolean
  is_demo_scheduled: boolean
  demo_date: string
  demo_time: string
  country?: string
  grade?: string
  demo_booking_date?: string
  rescheduled_by_name?: string
  demo_teacher_name?: string
  demo_teacher_phone?: string
  demo_id?: string
  lead_id?: string
  demo_session_subject?: string
  guardian_name?: string
  enrollmentStatus?: string
  student_time_zone?: string
  agent_name?: string
  [key: string]: any // Allow additional fields
}

export type DemoScheduledResponse = {
  success: boolean
  data: DemoScheduled[]
  pagination?: {
    page: number
    limit: number
    total: number
    total_pages: number
    count: number
    has_next: boolean
    has_prev: boolean
  }
}

export async function fetchDemoManagement(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    search?: string
  }
): Promise<DemoManagementResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.search) search.set("search", params.search)
  const qs = search.toString()
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/${qs ? `?${qs}` : ""}`

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch demo management data."
    throw new Error(message)
  }
  return payload as DemoManagementResponse
}

export async function fetchDemoScheduled(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    status?: string
    is_demo_scheduled?: boolean
    country?: string
    enrollmentStatus?: string
    search?: string
    demo_date?: string
  }
): Promise<DemoScheduledResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.status) search.set("status", params.status)
  if (params?.is_demo_scheduled !== undefined) search.set("is_demo_scheduled", String(params.is_demo_scheduled))
  if (params?.country) search.set("country", params.country)
  if (params?.enrollmentStatus) search.set("enrollmentStatus", params.enrollmentStatus)
  if (params?.search) search.set("search", params.search)
  if (params?.demo_date) search.set("demo_date", params.demo_date)
  const qs = search.toString()
  const url = `${INTERNAL_API_BASE}/lead-management/demo-scheduled${qs ? `?${qs}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch demo scheduled data."
    throw new Error(message)
  }
  return payload as DemoScheduledResponse
}

export type UpdateDemoAction = "reschedule" | "cancel"

export type UpdateDemoPayload = 
  | {
      action: "reschedule"
      demo_date: string
      demo_time: string
      reschedule_reason?: string
    }
  | {
      action: "cancel"
      cancellation_reason?: string
      notes?: string
    }

export type UpdateDemoResponse = {
  success: boolean
  message?: string
  data?: DemoManagement
}

export async function updateDemoManagement(
  demoId: string,
  payload: UpdateDemoPayload,
  token: string,
  tokenType = "Bearer"
): Promise<UpdateDemoResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/${demoId}`

  console.log("🔵 [updateDemoManagement] Request Details:", {
    url,
    demoId,
    payload,
  })

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  const responsePayload = await response.json().catch((error) => {
    console.error("🔴 [updateDemoManagement] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [updateDemoManagement] Response Payload:", responsePayload)

  if (!response.ok) {
    const message =
      responsePayload?.message ??
      responsePayload?.error ??
      responsePayload?.detail ??
      response.statusText ??
      "Unable to update demo."

    console.error("🔴 [updateDemoManagement] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      responsePayload,
    })

    throw new Error(message)
  }

  console.log("✅ [updateDemoManagement] Success:", responsePayload)
  return responsePayload as UpdateDemoResponse
}

export type DemoHistoryResponse = {
  success: boolean
  data?: DemoManagement
  message?: string
}

export async function fetchDemoHistory(
  demoId: string,
  token: string,
  tokenType = "Bearer"
): Promise<DemoHistoryResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/${demoId}`

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch demo history."
    throw new Error(message)
  }
  return payload as DemoHistoryResponse
}

// Confirm Demo
export type ConfirmDemoPayload = {
  teacher_id: string
  meeting_link: string
  student_demo_date: string
  student_demo_time: string
  student_demo_timezone: string
  teacher_demo_date: string
  teacher_demo_time: string
  teacher_demo_timezone: string
}

export type ConfirmDemoResponse = {
  success: boolean
  message?: string
  data?: DemoManagement
}

export async function confirmDemo(
  demoId: string,
  payload: ConfirmDemoPayload,
  token: string,
  tokenType = "Bearer"
): Promise<ConfirmDemoResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/confirm/${demoId}`

  console.log("🔵 [confirmDemo] Request Details:", {
    url,
    demoId,
    payload,
  })

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  const responsePayload = await response.json().catch((error) => {
    console.error("🔴 [confirmDemo] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [confirmDemo] Response Payload:", responsePayload)

  if (!response.ok) {
    const message =
      responsePayload?.message ??
      responsePayload?.error ??
      responsePayload?.detail ??
      response.statusText ??
      "Unable to confirm demo."

    console.error("🔴 [confirmDemo] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      responsePayload,
    })

    throw new Error(message)
  }

  console.log("✅ [confirmDemo] Success:", responsePayload)
  return responsePayload as ConfirmDemoResponse
}

// Dashboard
// Lead activity type
export type LeadActivity = {
  assigned_to: string
  country: string
  crm_stage: string
  description: string
  lead_id: string
  lead_name: string
  timestamp: string
  type: "demo_cancelled" | "demo_rescheduled" | "updated" | string
  category?: "lead"
}

// Curriculum activity type (folder/file shared)
export type CurriculumActivity = {
  type: "folder_shared" | "file_shared"
  description: string
  folder_id?: string
  folder_name?: string
  file_id?: string
  file_name?: string
  created_by: string
  assigned_to: string
  assigned_count: number
  timestamp: string
  category: "curriculum"
}

// Union type for all dashboard activities
export type DashboardActivity = LeadActivity | CurriculumActivity

export type CurriculumStats = {
  total_folders: number
  total_files: number
  total_shared_folders: number
  total_shared_files: number
}

export type DashboardData = {
  country_stats: Record<string, number>
  crm_stage_stats: Record<string, number>
  recent_activity: DashboardActivity[]
  total_assigned: number
  total_cancelled_demos: number
  total_confirmed_demos: number
  total_demo_booked: number
  total_leads: number
  total_pending_demos: number
  total_unassigned: number
  total_users: number
  users_with_assigned_leads: number
  curriculum?: CurriculumStats
}

export type DashboardResponse = {
  success: boolean
  data: DashboardData
}

export async function fetchDashboard(
  token: string,
  tokenType = "Bearer"
): Promise<DashboardResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/dashboard`
  console.log("🔵 [fetchDashboard] Request Details:", { url, method: "GET" })
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })
  const payload = await response.json().catch((error) => {
    console.error("🔴 [fetchDashboard] Failed to parse response JSON:", error)
    return {}
  })
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch dashboard data."
    console.error("🔴 [fetchDashboard] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      payload,
    })
    throw new Error(message)
  }
  console.log("✅ [fetchDashboard] Success:", payload)
  return payload as DashboardResponse
}

// Task Management Types
export type TaskPriority = "high" | "medium" | "low"
export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled"

export type Task = {
  id: string
  lead_id: string
  student_name: string
  due_date: string
  priority: TaskPriority
  status: TaskStatus
  comment?: string | null
  assigned_to?: string | null
  created_at?: string
  updated_at?: string
}

export type CreateTaskPayload = {
  lead_id: string
  student_name: string
  due_date: string
  priority?: TaskPriority
  status?: TaskStatus
  comment?: string
  assigned_to?: string
}

export type UpdateTaskPayload = Partial<CreateTaskPayload> & {
  assigned_to?: string | null
}

export type TasksResponse = {
  success: boolean
  data: Task[]
  pagination?: {
    page: number
    limit: number
    total: number
    total_pages: number
    count: number
    has_next: boolean
    has_prev: boolean
  }
  message?: string
}

export type TaskResponse = {
  success: boolean
  data: Task
  message?: string
}

// Task Management Functions
export async function fetchTasks(
  params: {
    page?: number
    limit?: number
    status?: TaskStatus
    priority?: TaskPriority
    assigned_to?: string
    lead_id?: string
  },
  token: string,
  tokenType = "Bearer"
): Promise<TasksResponse> {
  const url = new URL(`${INTERNAL_API_BASE}/tasks`, "http://localhost")

  if (params.page) url.searchParams.set("page", String(params.page))
  if (params.limit) url.searchParams.set("limit", String(params.limit))
  if (params.status) url.searchParams.set("status", params.status)
  if (params.priority) url.searchParams.set("priority", params.priority)
  if (params.assigned_to) url.searchParams.set("assigned_to", params.assigned_to)
  if (params.lead_id) url.searchParams.set("lead_id", params.lead_id)

  const response = await fetch(url.pathname + url.search, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `${tokenType} ${token}`.trim(),
    },
    cache: "no-store",
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error?.message ?? "Failed to fetch tasks")
  }

  return response.json() as Promise<TasksResponse>
}

export async function fetchTaskById(
  taskId: string,
  token: string,
  tokenType = "Bearer"
): Promise<TaskResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/tasks/${taskId}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `${tokenType} ${token}`.trim(),
    },
    cache: "no-store",
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error?.message ?? "Failed to fetch task")
  }

  return response.json() as Promise<TaskResponse>
}

export async function createTask(
  payload: CreateTaskPayload,
  token: string,
  tokenType = "Bearer"
): Promise<TaskResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `${tokenType} ${token}`.trim(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error?.message ?? "Failed to create task")
  }

  return response.json() as Promise<TaskResponse>
}

export async function updateTask(
  taskId: string,
  payload: UpdateTaskPayload,
  token: string,
  tokenType = "Bearer"
): Promise<TaskResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/tasks/${taskId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `${tokenType} ${token}`.trim(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error?.message ?? "Failed to update task")
  }

  return response.json() as Promise<TaskResponse>
}

export async function deleteTask(
  taskId: string,
  token: string,
  tokenType = "Bearer"
): Promise<{ success: boolean; message?: string }> {
  const response = await fetch(`${INTERNAL_API_BASE}/tasks/${taskId}`, {
    method: "DELETE",
    headers: {
      Authorization: `${tokenType} ${token}`.trim(),
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error?.message ?? "Failed to delete task")
  }

  if (response.status === 204) {
    return { success: true }
  }

  return response.json() as Promise<{ success: boolean; message?: string }>
}

// Demo Details by ID
export type DemoDetails = {
  _id: string
  lead_id: string
  demo_id: string
  student_name: string
  demo_date: string
  demo_time: string
  is_demo_booked: boolean
  is_demo_scheduled: boolean
  enrollmentStatus: "pending" | "enrolled" | "not_enrolled"
  demo_session_subject?: string
  grade?: string
  guardian_name?: string
  student_email?: string
  demo_teacher_id?: string
  demo_teacher_name?: string
  demo_teacher_phone?: string
  meeting_link?: string
  student_message_sent?: string[]
  teacher_message_sent?: string[]
  created_at?: string
  updated_at?: string
  synced_at?: string
  // Additional fields from demo booking
  agent_name?: string
  city?: string
  country?: string
  country_code?: string
  conversation_with_parents?: string
  guardian_relation?: string
  is_whatsapp?: string
  phone?: string
  preferred_topic?: string
  previous_class_feedback?: string
  school?: string
  student_contact_number?: string
  student_time_zone?: string
  lead_details?: {
    _id: string
    student_name: string
    parent_name: string
    email: string
    phone: string
    country: string
    grade?: string
    [key: string]: any
  }
  [key: string]: any
}

export type DemoDetailsResponse = {
  success: boolean
  data: DemoDetails
  message?: string
}

export async function getDemoDetailsById(
  demoId: string,
  token: string,
  tokenType = "Bearer"
): Promise<DemoDetailsResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/details/${demoId}`

  console.log("🔵 [getDemoDetailsById] Request Details:", {
    url,
    demoId,
  })

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch((error) => {
    console.error("🔴 [getDemoDetailsById] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [getDemoDetailsById] Response Payload:", payload)

  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to fetch demo details."

    console.error("🔴 [getDemoDetailsById] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      payload,
    })

    throw new Error(message)
  }

  console.log("✅ [getDemoDetailsById] Success:", payload)
  return payload as DemoDetailsResponse
}

// Edit Demo Payload
export type EditDemoPayload = {
  action: "edit"
  demo_date?: string
  demo_time?: string
  demo_session_subject?: string
  guardian_name?: string
  student_name?: string
  grade?: string
  city?: string
  country?: string
  country_code?: string
  student_contact_number?: string
  is_whatsapp?: string
  school?: string
  guardian_relation?: string
  previous_class_feedback?: string
  student_time_zone?: string
  preferred_topic?: string
  conversation_with_parents?: string
  agent_name?: string
}

export type EditDemoResponse = {
  success: boolean
  message?: string
  data?: DemoDetails
}

export async function editDemoScheduled(
  demoId: string,
  payload: EditDemoPayload,
  token: string,
  tokenType = "Bearer"
): Promise<EditDemoResponse> {
  const url = `${INTERNAL_API_BASE}/lead-management/demo-management/${demoId}`

  console.log("🔵 [editDemoScheduled] Request Details:", {
    url,
    demoId,
    payload,
  })

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `${tokenType} ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  const responsePayload = await response.json().catch((error) => {
    console.error("🔴 [editDemoScheduled] Failed to parse response JSON:", error)
    return {}
  })

  console.log("🟡 [editDemoScheduled] Response Payload:", responsePayload)

  if (!response.ok) {
    const message =
      responsePayload?.message ??
      responsePayload?.error ??
      responsePayload?.detail ??
      response.statusText ??
      "Unable to update demo."

    console.error("🔴 [editDemoScheduled] Error:", {
      status: response.status,
      statusText: response.statusText,
      message,
      responsePayload,
    })

    throw new Error(message)
  }

  console.log("✅ [editDemoScheduled] Success:", responsePayload)
  return responsePayload as EditDemoResponse
}