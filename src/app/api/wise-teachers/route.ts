import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";

  const instituteId = process.env.WISE_INSTITUTE_ID;
  const url = `https://api.wiseapp.live/institutes/${instituteId}/teachers?search=${encodeURIComponent(search)}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "user-agent": "WiseCoursesApp/1.0",
        "x-api-key": process.env.WISE_API_KEY!,
        "x-wise-namespace": process.env.WISE_NAMESPACE!,
        "Authorization": process.env.WISE_BASIC_AUTH_HEADER!,
      },
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Failed to fetch teachers" }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}