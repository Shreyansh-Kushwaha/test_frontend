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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log(`API URL for Updating: ${API_URL}/users/${id}`)
    const payload = await request.json()
    const backendResponse = await fetch(`${API_URL}/users/${id}`, {
      method: "PUT",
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
    console.error("Users update proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to update user. Please try again later.",
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log(`API URL for Deleting: ${API_URL}/users/${id}`)
    const backendResponse = await fetch(`${API_URL}/users/${id}`, {
      method: "DELETE",
      headers: createHeaders(request),
    })

    if (backendResponse.status === 204) {
      return new NextResponse(null, { status: 204 })
    }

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
    console.error("Users delete proxy error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete user. Please try again later.",
      },
      { status: 500 }
    )
  }
}

