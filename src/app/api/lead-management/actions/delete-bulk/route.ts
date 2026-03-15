import { NextResponse, NextRequest } from "next/server"
import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    const url = `${API_URL}/lead-management/actions/delete-bulk`

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete leads."
    return NextResponse.json({ message }, { status: 500 })
  }
}