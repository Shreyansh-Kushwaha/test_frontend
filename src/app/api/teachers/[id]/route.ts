import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const teacherId = id
  const url = `${API_URL}/teachers/${teacherId}`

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
      error instanceof Error ? error.message : "Failed to fetch teacher."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const teacherId = id
  const url = `${API_URL}/teachers/${teacherId}`

  try {
    const payload = await request.json()

    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update teacher."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const teacherId = id
  const url = `${API_URL}/teachers/${teacherId}`

  try {
    const payload = await request.json()

    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update teacher."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const teacherId = id
  const url = `${API_URL}/teachers/${teacherId}`

  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
    })

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete teacher."
    return NextResponse.json({ message }, { status: 500 })
  }
}

