import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const url = `${API_URL}/lead-management/${id}`

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch lead."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const url = `${API_URL}/lead-management/${id}`

  try {
    const body = await request.json().catch(() => ({}))

    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update lead."
    return NextResponse.json({ message }, { status: 500 })
  }
}


