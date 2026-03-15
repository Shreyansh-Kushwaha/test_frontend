import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const AUTH_TOKEN_COOKIE = "auth_token"
const AUTH_USER_COOKIE = "auth_user"

const ADMIN_ONLY_PATHS = [
  "/import-data",
]

// Paths that teachers cannot access (they can only access dashboard and curriculum-management)
const TEACHER_RESTRICTED_PATHS = [
  "/member-management",
  "/teacher-management",
  "/leads-management",
  "/add-lead",
  "/lead-assignment",
  "/demo-booking-form",
  "/demo-management",
  "/demo-scheduled",
  "/task-management",
  "/import-data",
]

const PROTECTED_PATHS = [
  "/dashboard",
  "/member-management",
  "/teacher-management",
  "/curriculum-management",
  "/leads-management",
  "/add-lead",
  "/demo-booking-form",
  "/demo-management",
  "/demo-scheduled",
  "/import-data",
  "/lead-assignment",
  "/task-management",
  "/my-account",
]

function isPathMatch(pathname: string, basePath: string) {
  return pathname === basePath || pathname.startsWith(`${basePath}/`)
}

function shouldProtectPath(pathname: string) {
  return PROTECTED_PATHS.some((route) => isPathMatch(pathname, route))
}

function isAdminOnlyPath(pathname: string) {
  return ADMIN_ONLY_PATHS.some((route) => isPathMatch(pathname, route))
}

function isTeacherRestrictedPath(pathname: string) {
  return TEACHER_RESTRICTED_PATHS.some((route) => isPathMatch(pathname, route))
}

function parseUserCookie(userCookie?: string) {
  if (!userCookie) {
    return null
  }

  try {
    const decoded = decodeURIComponent(userCookie)
    return JSON.parse(decoded) as { is_admin?: boolean; is_manager?: boolean; is_teacher?: boolean }
  } catch {
    try {
      return JSON.parse(userCookie) as { is_admin?: boolean; is_manager?: boolean; is_teacher?: boolean }
    } catch (error) {
      console.error("Failed to parse auth_user cookie", error)
      return null
    }
  }
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (!shouldProtectPath(pathname)) {
    return NextResponse.next()
  }

  const token = request.cookies.get(AUTH_TOKEN_COOKIE)?.value
  const userCookie = request.cookies.get(AUTH_USER_COOKIE)?.value

  if (!token || !userCookie) {
    const loginUrl = new URL("/auth/login", request.url)
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`)
    return NextResponse.redirect(loginUrl)
  }

  const user = parseUserCookie(userCookie)

  if (!user) {
    const loginUrl = new URL("/auth/login", request.url)
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`)
    return NextResponse.redirect(loginUrl)
  }

  // Check admin-only paths (only admins can access)
  // Sales Managers can access all other protected paths
  if (isAdminOnlyPath(pathname) && !user.is_admin) {
    const dashboardUrl = new URL("/dashboard", request.url)
    return NextResponse.redirect(dashboardUrl)
  }

  // Teachers can only access dashboard and curriculum-management
  if (user.is_teacher && isTeacherRestrictedPath(pathname)) {
    const dashboardUrl = new URL("/dashboard", request.url)
    return NextResponse.redirect(dashboardUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/member-management/:path*",
    "/teacher-management/:path*",
    "/curriculum-management/:path*",
    "/leads-management/:path*",
    "/add-lead/:path*",
    "/lead-assignment/:path*",
    "/demo-booking-form/:path*",
    "/demo-management/:path*",
    "/demo-scheduled/:path*",
    "/import-data/:path*",
    "/task-management/:path*",
    "/my-account/:path*",
  ],
}

