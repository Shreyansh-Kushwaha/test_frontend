import { NextRequest, NextResponse } from "next/server"

import { API_URL } from "@/config/apiUrl"

function createHeaders(request: NextRequest, includeContentType = false) {
  const headers: Record<string, string> = {}
  const authHeader = request.headers.get("authorization")

  if (authHeader) {
    headers.Authorization = authHeader
  }

  if (includeContentType) {
    headers["Content-Type"] = "application/json"
  }

  return headers
}

export async function GET(request: NextRequest) {
  try {
    const backendUrl = new URL(`${API_URL}/users/`);
    console.log("Backend URL:", { backendUrl })
    const searchParams = request.nextUrl.searchParams
    searchParams.forEach((value, key) => {
      backendUrl.searchParams.set(key, value)
    })

    console.log("Create Headers:", { createHeaders: createHeaders(request) })

    const backendResponse = await fetch(backendUrl.toString(), {
      headers: createHeaders(request),
      cache: "no-store",
    });

    console.log("Backend Response:", { backendResponse })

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
    console.error("Users fetch proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to load users. Please try again later.",
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    const backendResponse = await fetch(`${API_URL}/users/`, {
      method: "POST",
      headers: createHeaders(request, true),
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
    console.error("Users create proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to create user. Please try again later.",
      },
      { status: 500 }
    )
  }
}

