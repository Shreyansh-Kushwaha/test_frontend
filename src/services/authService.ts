const AUTH_API_BASE = "/api/auth"

export type AuthUser = {
  id: string
  user_name: string
  full_name: string
  email: string
  phone_number?: string
  role?: string
  designation?: string
  is_admin: boolean
  is_manager: boolean
  is_teacher: boolean
  created_at?: string
  updated_at?: string
}

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  access_token: string
  success: boolean
  token_type: string
  user: AuthUser
}

export async function login(
  payload: LoginPayload,
  init?: RequestInit
): Promise<LoginResponse> {
  const response = await fetch(`${AUTH_API_BASE}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(payload),
    ...init,
  })

  const data = (await response.json()) as LoginResponse & {
    message?: string
    detail?: string
    error?: string
  }

  if (!response.ok || !data.success) {
    const message =
      data?.message ??
      data?.detail ??
      data?.error ??
      "Unable to sign in with the provided credentials."
    throw new Error(message)
  }

  return data
}

export type SendOTPPayload = {
  email: string
}

export type SendOTPResponse = {
  success: boolean
  message: string
  verification_token: string
  expires_in: number
}

export type VerifyOTPPayload = {
  verification_token: string
  otp: string
  token?: string // Alternative field name
  timezone?: string
}

export type VerifyOTPResponse = {
  success: boolean
  message: string
  email: string
  verified_at: string
}

export async function sendOTP(
  payload: SendOTPPayload,
  init?: RequestInit
): Promise<SendOTPResponse> {
  const response = await fetch(`${AUTH_API_BASE}/send-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(payload),
    ...init,
  })

  const data = (await response.json()) as SendOTPResponse & {
    message?: string
    error?: string
  }

  if (!response.ok || !data.success) {
    const message =
      data?.message ?? data?.error ?? "Unable to send OTP. Please try again."
    throw new Error(message)
  }

  return data
}

export async function verifyOTP(
  payload: VerifyOTPPayload,
  init?: RequestInit
): Promise<VerifyOTPResponse> {
  // Support both verification_token and token field names
  const requestPayload = {
    verification_token: payload.verification_token || payload.token,
    otp: payload.otp,
    timezone: payload.timezone,
  }

  const response = await fetch(`${AUTH_API_BASE}/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(requestPayload),
    ...init,
  })

  const data = (await response.json()) as VerifyOTPResponse & {
    message?: string
    error?: string
  }

  if (!response.ok || !data.success) {
    const message =
      data?.message ?? data?.error ?? "Unable to verify OTP. Please try again."
    throw new Error(message)
  }

  return data
}

export type ForgotPasswordPayload = {
  email: string
}

export type ForgotPasswordResponse = {
  success: boolean
  message: string
  reset_token?: string
  expires_in?: number
}

export type ResetPasswordPayload = {
  reset_token?: string
  token?: string // Alternative field name
  password?: string
  new_password?: string // Alternative field name
}

export type ResetPasswordResponse = {
  success: boolean
  message: string
  email?: string
}

export async function forgotPassword(
  payload: ForgotPasswordPayload,
  init?: RequestInit
): Promise<ForgotPasswordResponse> {
  const response = await fetch(`${AUTH_API_BASE}/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(payload),
    ...init,
  })

  const data = (await response.json()) as ForgotPasswordResponse & {
    message?: string
    error?: string
  }

  if (!response.ok || !data.success) {
    const message =
      data?.message ?? data?.error ?? "Unable to send password reset email. Please try again."
    throw new Error(message)
  }

  return data
}

export async function resetPassword(
  payload: ResetPasswordPayload,
  init?: RequestInit
): Promise<ResetPasswordResponse> {
  // Support both field name variations
  const requestPayload = {
    reset_token: payload.reset_token || payload.token,
    password: payload.password || payload.new_password,
  }

  const response = await fetch(`${AUTH_API_BASE}/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(requestPayload),
    ...init,
  })

  const data = (await response.json()) as ResetPasswordResponse & {
    message?: string
    error?: string
  }

  if (!response.ok || !data.success) {
    const message =
      data?.message ?? data?.error ?? "Unable to reset password. Please try again."
    throw new Error(message)
  }

  return data
}

