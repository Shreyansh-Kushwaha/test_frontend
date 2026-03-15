import { NextRequest, NextResponse } from "next/server"
import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    const userAgent = request.headers.get("user-agent") || "";
    const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";

    const backendResponse = await fetch(`${API_URL}/auth/verify-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": userAgent,  
        "X-Forwarded-For": ip     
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
    console.error("Verify OTP proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify OTP. Please try again later.",
      },
      { status: 500 }
    )
  }
}
