import { NextResponse } from "next/server";

// Update the type definition for context
export async function GET(
  request: Request, 
  context: { params: Promise<{ id: string }> } // params is now a Promise
) {
  // AWAIT the params here to extract the ID correctly
  const { id } = await context.params; 
  
  const { searchParams } = new URL(request.url);
  const startTime = searchParams.get("startTime");
  const endTime = searchParams.get("endTime");
  
  if (!startTime || !endTime) {
    return NextResponse.json({ error: "Start and End times are required" }, { status: 400 });
  }

  const instituteId = process.env.WISE_INSTITUTE_ID;
  
  // Use encodeURIComponent to safely format the dates
  const url = `https://api.wiseapp.live/institutes/${instituteId}/teachers/${id}/availability?startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`;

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
      console.error(`Wise API Error (${res.status}):`, errorText); 
      return NextResponse.json({ error: errorText }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Internal Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}