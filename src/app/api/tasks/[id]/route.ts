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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const url = `${API_URL}/tasks/${id}`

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
    const message = error instanceof Error ? error.message : "Failed to fetch task."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const url = `${API_URL}/tasks/${id}`

  try {
    const body = await request.json()
    const headers = createHeaders(request)
    
    const res = await fetch(url, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update task."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const url = `${API_URL}/tasks/${id}`

  try {
    const headers = createHeaders(request)
    const res = await fetch(url, {
      method: "DELETE",
      headers,
      cache: "no-store",
    })

    if (res.status === 204) {
      return NextResponse.json({ success: true }, { status: 204 })
    }

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete task."
    return NextResponse.json({ message }, { status: 500 })
  }
}

