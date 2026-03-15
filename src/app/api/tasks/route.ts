import { NextResponse, NextRequest } from "next/server"
import Cookies from "js-cookie"
import { API_URL } from "@/config/apiUrl"

function createHeaders(request: NextRequest) {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization")
  const token = authHeader || (Cookies.get("auth_token") ?? "")
  const tokenType = authHeader ? "" : (Cookies.get("auth_token_type") ?? "Bearer")
  const authToken = authHeader || (tokenType ? `${tokenType} ${token}` : token).trim()

  return {
    Authorization: authToken,
    "Content-Type": "application/json",
  }
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.search || ""
  const url = `${API_URL}/tasks/${search}`

  try {
    const headers = createHeaders(request)
    const res = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch tasks."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const url = `${API_URL}/tasks/`

  try {
    const body = await request.json()
    const headers = createHeaders(request)
    
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create task."
    return NextResponse.json({ message }, { status: 500 })
  }
}

