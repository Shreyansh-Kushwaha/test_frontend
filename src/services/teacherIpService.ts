const INTERNAL_API_BASE = "/api"

export type TeacherIPLog = {
  _id: string
  teacherId: string
  teacher_name?: string
  device_ip?: string
  device_type?: string
  device_brand?: string 
  os?: string      
  browser?: string  
  timezone?: string
  location?: string
  logged_at?: string
  is_suspicious?: boolean 
}

export type TeacherIPResponse = {
  success?: boolean
  data: TeacherIPLog[]
  pagination?: {
    count?: number
    has_next?: boolean
    has_prev?: boolean
    limit?: number
    page?: number
    total_records?: number 
    total_pages?: number
  }
  statistics?: { total_logs: number; unique_teachers: number }
}

export async function fetchTeacherIPs(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    search?: string
    start_date?: string
    end_date?: string
    device_type?: string
    timezone?: string
    location?: string
  }
): Promise<TeacherIPResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.search) search.set("search", params.search)
  if (params?.start_date) search.set("start_date", params.start_date)
  if (params?.end_date) search.set("end_date", params.end_date)
  if (params?.device_type) search.set("device_type", params.device_type)
  if (params?.timezone) search.set("timezone", params.timezone)
  if (params?.location) search.set("location", params.location)

  const url = `${INTERNAL_API_BASE}/teacher-ip?${search.toString()}`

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
    const message = payload?.message ?? response.statusText ?? "Unable to fetch teacher IP logs."
    throw new Error(message)
  }

  return payload as TeacherIPResponse
}


export type TeacherLocationHistory = {
  ip: string
  location: string
  device: string
  os: string | null
  timezone: string
  last_seen: string
  login_count: number
}

export async function fetchTeacherLocationHistory(
  token: string, 
  tokenType: string, 
  teacherId: string
): Promise<TeacherLocationHistory[]> {
  // We now use the SAME route, but add query params
  const res = await fetch(`${INTERNAL_API_BASE}/teacher-ip?teacherId=${teacherId}&history=true`, {
     headers: { Authorization: `${tokenType} ${token}` }
  })
  
  const data = await res.json()
  return data.success ? data.data : []
}
