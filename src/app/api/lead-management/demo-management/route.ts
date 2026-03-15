import { NextResponse, NextRequest } from "next/server"

import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  const search = request.nextUrl.search || ""
  const url = `${API_URL}/lead-management/demo-management${search}`

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: request.headers.get("authorization") ?? "",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    const data = await res.json().catch(() => ({}));
    console.log("Demo management data", data);
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch demo management data."
    return NextResponse.json({ message }, { status: 500 })
  }
}

