const INTERNAL_API_BASE = "/api"

type PaginationResponse = {
  count: number
  has_next: boolean
  has_prev: boolean
  limit: number
  page: number
  total: number
  total_pages: number
}

export type ApiUser = {
  id: string
  user_name: string
  full_name: string
  email: string
  phone_number: string
  designation: string | null
  is_admin: boolean
  is_manager: boolean
  is_teacher: boolean
  sales_manager_id?: string | null
  sales_member_id?: string | null
  teacher_id?: string | null
  created_at?: string
  updated_at?: string
  assigned_resources?: string[] // <-- ADDED THIS LINE
}

export type RoleFilter = "admin" | "sales_manager" | "sales_member" | "teacher" | ""

type UsersResponse = {
  success: boolean
  users: ApiUser[]
  pagination: PaginationResponse
  message?: string
}

export type CreateUserPayload = {
  full_name: string
  user_name: string
  email: string
  password: string
  phone_number?: string
  designation?: string
  is_admin: boolean
  is_manager: boolean
  is_teacher?: boolean
  sales_manager_id?: string
  sales_member_id?: string
  teacher_id?: string
}

export type UpdateUserPayload = Partial<CreateUserPayload> & {
  sales_manager_id?: string | null
  sales_member_id?: string | null
  teacher_id?: string | null
  is_teacher?: boolean
}

function buildAuthHeader(token: string, tokenType = "Bearer") {
  return `${tokenType} ${token}`.trim()
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      data?.message ??
      data?.detail ??
      data?.error ??
      response.statusText ??
      "An unexpected error occurred."
    throw new Error(message)
  }

  return data as T
}

export async function fetchUsers(
  {
    page,
    limit,
    search,
    role,
  }: { page?: number; limit?: number; search?: string; role?: RoleFilter },
  token: string,
  tokenType?: string
) {
  const url = new URL(`${INTERNAL_API_BASE}/users`, "http://localhost")

  if (page) url.searchParams.set("page", String(page))
  if (limit) url.searchParams.set("limit", String(limit))
  if (search && search.trim().length > 0) {
    url.searchParams.set("search", search.trim())
  }
  if (role && role.trim().length > 0) {
    url.searchParams.set("role", role.trim())
  }

  const response = await fetch(url.pathname + url.search, {
    headers: {
      "Content-Type": "application/json",
      Authorization: buildAuthHeader(token, tokenType),
    },
    cache: "no-store",
  })

  return handleResponse<UsersResponse>(response)
}

export async function createUser(
  payload: CreateUserPayload,
  token: string,
  tokenType?: string
) {
  const response = await fetch(`${INTERNAL_API_BASE}/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildAuthHeader(token, tokenType),
    },
    body: JSON.stringify(payload),
  })

  return handleResponse<{ success: boolean; user?: ApiUser; message?: string }>(
    response
  )
}

export async function updateUser(
  userId: string,
  payload: UpdateUserPayload,
  token: string,
  tokenType?: string
) {
  const response = await fetch(`${INTERNAL_API_BASE}/users/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildAuthHeader(token, tokenType),
    },
    body: JSON.stringify(payload),
  })

  return handleResponse<{ success: boolean; user?: ApiUser; message?: string }>(
    response
  )
}

export async function deleteUser(
  userId: string,
  token: string,
  tokenType?: string
) {
  const response = await fetch(`${INTERNAL_API_BASE}/users/${userId}`, {
    method: "DELETE",
    headers: {
      Authorization: buildAuthHeader(token, tokenType),
    },
  })

  if (response.status === 204) {
    return { success: true }
  }

  return handleResponse<{ success: boolean; message?: string }>(response)
}