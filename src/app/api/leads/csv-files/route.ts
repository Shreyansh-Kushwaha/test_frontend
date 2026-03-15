import { NextRequest, NextResponse } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  try {
    const backendUrl = `${API_URL}/leads/csv-files`
    const authHeader = request.headers.get("authorization") ?? undefined

    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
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
    console.error("CSV files fetch proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch CSV files. Please try again later.",
      },
      { status: 500 }
    )
  }
}

