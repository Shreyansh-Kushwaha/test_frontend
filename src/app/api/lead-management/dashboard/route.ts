import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  const url = `${API_URL}/lead-management/dashboard`;
  const authHeader = request.headers.get("auth_token") ?? "";
  console.log("Authorization Header:", { url, authHeader })

  try {
    console.log("🔵 [API Route /dashboard] Forwarding GET request:", { url })
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))
    console.log("🟢 [API Route /dashboard] Backend GET response:", { status: res.status, data })
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch dashboard data."
    console.log("🔴 [API Route /dashboard] Error:", { message, error })
    return NextResponse.json({ message }, { status: 500 })
  }
}

