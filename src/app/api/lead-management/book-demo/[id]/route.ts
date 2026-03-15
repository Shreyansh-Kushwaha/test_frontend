import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authHeader = request.headers.get("authorization") ?? ""
  
  try {
    const body = await request.json()
    
    console.log("🔵 [API Route] POST /api/lead-management/book-demo/[id]:", {
      id,
      body,
      authHeader: authHeader ? `${authHeader.substring(0, 20)}...` : "missing",
    })

    const url = `${API_URL}/lead-management/book-demo/${id}`
    
    console.log("🟢 [API Route] Forwarding to backend:", {
      url,
      method: "POST",
    })

    const res = await fetch(url, {
      method: "POST",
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
      // If JSON parsing fails, try to get text
      const text = await res.text().catch(() => "")
      console.error("🔴 [API Route] Failed to parse JSON, response text:", text)
      return { message: text || "Unknown error", status: res.status }
    })

    console.log("✅ [API Route] Response data:", data)

    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    console.error("🔴 [API Route] Error:", error)
    const message =
      error instanceof Error ? error.message : "Failed to book demo."
    return NextResponse.json({ message, error: String(error) }, { status: 500 })
  }
}

