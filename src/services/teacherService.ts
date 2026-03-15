const INTERNAL_API_BASE = "/api"

function buildAuthHeader(token?: string, tokenType = "Bearer") {
  if (!token) return {}
  return { Authorization: `${tokenType} ${token}` }
}

export type Teacher = {
  _id: string
  teacher_name: string
  teacher_id?: string
  teacher_email: string
  teacher_contact_number: string
  country_code: string
  date_of_birth?: string
  subjects: string[]
  grades: string[]
  status: "Active" | "Paused" | "Dropped" | "Resigned/ Left"
  gender: "M" | "F" | "O"
  joined_on?: string
  aadhar_card_number?: string
  pan_card_number?: string
  bank_account_holder_name?: string
  bank_account_number?: string
  bank_ifsc_code?: string
  bank_name?: string
  upi_id?: string
  linkedin_profile_link?: string
  profile_pic_url?: string
  agreement?: string
  agreement_file_url?: string
  aadhar_file_url?: string
  cancelled_cheque_url?: string
  pan_card_url?: string
  created_at?: string
  updated_at?: string
}

export type TeacherResponse = {
  success: boolean
  data: Teacher
  message?: string
}

export type TeachersResponse = {
  success: boolean
  data: Teacher[]
  count?: number
  statistics?: {
    total_teachers: number
    status: {
      Active: number
      Dropped: number
      "Resigned/Left": number
      Paused: number
    }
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

export type CreateTeacherPayload = {
  teacher_name: string
  teacher_email: string
  teacher_id?: string
  teacher_contact_number: string
  country_code: string
  date_of_birth?: string
  subjects: string[]
  grades: string[]
  status: "Active" | "Paused" | "Dropped" | "Resigned/ Left"
  gender: "M" | "F" | "O"
  joined_on?: string
  aadhar_card_number?: string
  pan_card_number?: string
  bank_account_holder_name?: string
  bank_account_number?: string
  bank_ifsc_code?: string
  bank_name?: string
  upi_id?: string
  linkedin_profile_link?: string
  profile_pic_url?: string
  agreement?: string
  agreement_file_url?: string
  aadhar_file_url?: string
  cancelled_cheque_url?: string
  pan_card_url?: string
}

export type UploadFileResponse = {
  success: boolean
  file_url: string
  filename: string
  content_type: string
}

export async function uploadFile(
  file: File,
  token: string,
  tokenType = "Bearer"
): Promise<UploadFileResponse> {
  const formData = new FormData()
  formData.append("file", file)

  const response = await fetch(`${INTERNAL_API_BASE}/upload`, {
    method: "POST",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
    },
    body: formData,
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to upload file."
    throw new Error(message)
  }
  return payload as UploadFileResponse
}

export async function fetchTeachers(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    search?: string
    status?: string
    subject?: string
    gender?: string
  }
): Promise<TeachersResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.search) search.set("search", params.search)
  if (params?.status) search.set("status", params.status)
  if (params?.subject) search.set("subject", params.subject)
  if (params?.gender) search.set("gender", params.gender)
  const qs = search.toString()
  const url = `${INTERNAL_API_BASE}/teachers/${qs ? `?${qs}` : ""}`

  const response = await fetch(url, {
    method: "GET",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch teachers."
    throw new Error(message)
  }
  return payload as TeachersResponse
}


export async function fetchTeacherById(
  teacherId: string,
  token: string,
  tokenType = "Bearer"
): Promise<TeacherResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/teachers/${teacherId}`, {
    method: "GET",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch teacher."
    throw new Error(message)
  }
  return payload as TeacherResponse
}

export async function createTeacher(
  body: CreateTeacherPayload,
  token?: string,
  tokenType = "Bearer"
): Promise<TeacherResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/teachers/`, {
    method: "POST",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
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
      "Unable to create teacher."
    throw new Error(message)
  }
  return payload as TeacherResponse
}

export async function updateTeacher(
  teacherId: string,
  body: Partial<CreateTeacherPayload>,
  token: string,
  tokenType = "Bearer"
): Promise<TeacherResponse> {
  const requestBody = JSON.stringify(body)

  console.log("[teacherService] updateTeacher request:", {
    teacherId,
    url: `${INTERNAL_API_BASE}/teachers/${teacherId}`,
    body: requestBody,
    fileUrls: {
      profile_pic_url: body.profile_pic_url,
      agreement_file_url: body.agreement_file_url,
      aadhar_file_url: body.aadhar_file_url,
      pan_card_url: body.pan_card_url,
      cancelled_cheque_url: body.cancelled_cheque_url,
    }
  })

  const response = await fetch(`${INTERNAL_API_BASE}/teachers/${teacherId}`, {
    method: "PUT",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
      "Content-Type": "application/json",
    },
    body: requestBody,
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ??
      payload?.error ??
      payload?.detail ??
      response.statusText ??
      "Unable to update teacher."
    throw new Error(message)
  }
  return payload as TeacherResponse
}

export type DeleteTeacherResponse = {
  success: boolean
  message?: string
}

export async function deleteTeacher(
  teacherId: string,
  token: string,
  tokenType = "Bearer"
): Promise<DeleteTeacherResponse> {
  const response = await fetch(`${INTERNAL_API_BASE}/teachers/${teacherId}`, {
    method: "DELETE",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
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
      "Unable to delete teacher."
    throw new Error(message)
  }
  return payload as DeleteTeacherResponse
}

export type SimplifiedTeacher = {
  _id: string
  teacher_id: string
  teacher_name: string
  mobile_number: string
}

export type SimplifiedTeachersResponse = {
  success: boolean
  data: SimplifiedTeacher[]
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

export async function fetchSimplifiedTeachers(
  token: string,
  tokenType = "Bearer",
  params?: {
    page?: number
    limit?: number
    search?: string
  }
): Promise<SimplifiedTeachersResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  if (params?.search) search.set("search", params.search)
  const qs = search.toString()
  const url = `${INTERNAL_API_BASE}/teachers/simplified${qs ? `?${qs}` : ""}`

  const response = await fetch(url, {
    method: "GET",
    // @ts-ignore
    headers: {
      ...buildAuthHeader(token, tokenType),
      "Content-Type": "application/json",
    },
    cache: "no-store",
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      payload?.message ?? response.statusText ?? "Unable to fetch teachers."
    throw new Error(message)
  }
  return payload as SimplifiedTeachersResponse
}