import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  
  if (!startDate || !endDate) {
    return NextResponse.json({ error: "Start and End dates are required" }, { status: 400 });
  }

  const instituteId = process.env.WISE_INSTITUTE_ID;
  const url = `https://api.wiseapp.live/institutes/${instituteId}/sessions?paginateBy=DATE&showFeedbackData=true&startDate=${startDate}&endDate=${endDate}`;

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
      const errorText = await res.text();
      console.error("Wise API Error:", res.status, errorText);
      return NextResponse.json({ error: errorText }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Internal Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}