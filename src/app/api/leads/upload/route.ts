import { NextRequest, NextResponse } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    const backendUrl = `${API_URL}/leads/upload`
    const authHeader = request.headers.get("authorization") ?? undefined
    const incomingFormData = await request.formData()
    const formData = new FormData()

    for (const [key, value] of incomingFormData.entries()) {
      if (value instanceof File) {
        formData.append(key, value, value.name)
      } else {
        formData.append(key, value.toString())
      }
    }

    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: {
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: formData,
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
    console.error("Leads upload proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to upload leads. Please try again later.",
      },
      { status: 500 }
    )
  }
}

