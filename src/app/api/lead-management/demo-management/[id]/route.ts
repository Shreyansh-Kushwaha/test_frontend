import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authHeader = request.headers.get("authorization") ?? ""
  
  try {
    const url = `${API_URL}/lead-management/demo-management/${id}`
    console.log("API URL", url)
    
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    console.log("API Response:", res);

    const data = await res.json().catch(async () => {
      const text = await res.text().catch(() => "")
      console.error("🔴 [API Route] Failed to parse JSON, response text:", text)
      return { message: text || "Unknown error", status: res.status }
    })

    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error("🔴 [API Route] Error:", error)
    const message =
      error instanceof Error ? error.message : "Failed to fetch demo history."
    return NextResponse.json({ message, error: String(error) }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authHeader = request.headers.get("authorization") ?? ""
  
  try {
    const body = await request.json()
    
    console.log("🔵 [API Route] PUT /api/lead-management/demo-management/[id]:", {
      id,
      body,
      authHeader: authHeader ? `${authHeader.substring(0, 20)}...` : "missing",
    })

    const url = `${API_URL}/lead-management/demo-management/${id}`
    
    console.log("🟢 [API Route] Forwarding to backend:", {
      url,
      method: "PUT",
    })

    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    console.log("🟡 [API Route] Backend response:", {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
    })

    const data = await res.json().catch(async () => {
      const text = await res.text().catch(() => "")
      console.error("🔴 [API Route] Failed to parse JSON, response text:", text)
      return { message: text || "Unknown error", status: res.status }
    })

    console.log("✅ [API Route] Response data:", data)

    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error("🔴 [API Route] Error:", error)
    const message =
      error instanceof Error ? error.message : "Failed to update demo."
    return NextResponse.json({ message, error: String(error) }, { status: 500 })
  }
}

