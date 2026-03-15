import { NextRequest, NextResponse } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    console.log("payload", payload);
    const backendResponse = await fetch(`${API_URL}/auth/send-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    console.log("backendResponse", backendResponse);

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
    console.error("Send OTP proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to send OTP. Please try again later.",
      },
      { status: 500 }
    )
  }
}

