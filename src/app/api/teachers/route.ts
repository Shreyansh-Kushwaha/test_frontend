import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  const search = request.nextUrl.search || "";
  console.log("search", search);
  const url = `${API_URL}/teachers/${search}`;
  console.log("url", url);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch teachers."
    return NextResponse.json({ message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    const url = `${API_URL}/teachers/`

    const res = await fetch(url, {
      method: "POST",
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
      error instanceof Error ? error.message : "Failed to create teacher."
    return NextResponse.json({ message }, { status: 500 })
  }
}

