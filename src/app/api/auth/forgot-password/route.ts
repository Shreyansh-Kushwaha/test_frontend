import { NextRequest, NextResponse } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    const backendResponse = await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const bodyText = await backendResponse.text()
    const contentType =
      backendResponse.headers.get("content-type") ?? "application/json"

    return new NextResponse(bodyText, {
      status: backendResponse.status,
      headers: {
        "Content-Type": contentType,
      },
    })
  } catch (error) {
    console.error("Forgot password proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to process password reset request. Please try again later.",
      },
      { status: 500 }
    )
  }
}

