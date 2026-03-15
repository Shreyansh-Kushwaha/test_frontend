import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import { API_URL } from "@/config/apiUrl"

// Base URL for the backend availability route
const BASE_URL = `${API_URL}/availability`

// Helper to get headers (Same as your main route)
async function getAuthHeaders() {
  const cookieStore = await cookies()
  const token = cookieStore.get("auth_token")?.value

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

/**
 * PUT /api/teacher-availability/[id]
 * Proxies the request to Backend: PUT /api/availability/<slot_id>
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params // Await params in newer Next.js versions
    const body = await req.json()
    const headers = await getAuthHeaders()

    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error("Teacher Availability PUT Error:", error)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/teacher-availability/[id]
 * Proxies the request to Backend: DELETE /api/availability/<slot_id>
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headers = await getAuthHeaders()

    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "DELETE",
      headers,
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error("Teacher Availability DELETE Error:", error)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    )
  }
}