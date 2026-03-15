// import { NextResponse, NextRequest } from "next/server"

// export async function GET(request: NextRequest) {
//   const url = request.nextUrl
//   const page = Number(url.searchParams.get("page") ?? "1")
//   const limit = Number(url.searchParams.get("limit") ?? "10")
//   const search = url.searchParams.get("search") ?? ""
//   const startDate = url.searchParams.get("start_date")
//   const endDate = url.searchParams.get("end_date")
//   const deviceType = url.searchParams.get("device_type")
//   const timezone = url.searchParams.get("timezone")
//   const location = url.searchParams.get("location")

//   // Simple in-memory mock data for development/demo purposes
//   const all = Array.from({ length: 36 }).map((_, i) => ({
//     _id: `log-${i + 1}`,
//     teacherId: `T-${1000 + i}`,
//     teacher_name: `Teacher ${i + 1}`,
//     device_ip: `192.168.1.${(i % 254) + 1}`,
//     device_type: i % 3 === 0 ? "Laptop" : i % 3 === 1 ? "Mobile" : "Tablet",
//     timezone: i % 2 === 0 ? "UTC+5:30" : "UTC+0",
//     location: i % 2 === 0 ? "Bengaluru, IN" : "London, UK",
//     logged_at: new Date(Date.now() - i * 1000 * 60 * 60).toISOString(),
//   }))

//   let filtered = all
//   if (search) {
//     filtered = filtered.filter((a) =>
//       [a.teacher_name, a.teacherId, a.device_ip, a.location].some((s) => s?.toLowerCase().includes(search.toLowerCase()))
//     )
//   }

//   if (deviceType) {
//     filtered = filtered.filter((a) => a.device_type?.toLowerCase() === deviceType.toLowerCase())
//   }

//   if (timezone) {
//     filtered = filtered.filter((a) => a.timezone === timezone)
//   }

//   if (location) {
//     filtered = filtered.filter((a) => a.location?.toLowerCase().includes(location.toLowerCase()))
//   }

//   if (startDate) {
//     const from = new Date(startDate)
//     filtered = filtered.filter((a) => new Date(a.logged_at) >= from)
//   }

//   if (endDate) {
//     const to = new Date(endDate)
//     filtered = filtered.filter((a) => new Date(a.logged_at) <= to)
//   }

//   const start = (page - 1) * limit
//   const paged = filtered.slice(start, start + limit)

//   const response = {
//     success: true,
//     data: paged,
//     pagination: {
//       count: paged.length,
//       has_next: start + limit < filtered.length,
//       has_prev: page > 1,
//       limit,
//       page,
//       total: filtered.length,
//       total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
//     },
//     statistics: {
//       total_logs: filtered.length,
//       unique_teachers: new Set(filtered.map((x) => x.teacherId)).size,
//     },
//   }

//   return NextResponse.json(response)
// }


// app/api/teacher-ip/route.ts


import { NextResponse, NextRequest } from "next/server"
import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const teacherId = searchParams.get("teacherId")
    const isHistory = searchParams.get("history") === "true"
    const authHeader = request.headers.get("authorization")

    let backendUrl = ""

    // --- LOGIC BRANCHING ---
    if (teacherId && isHistory) {
      // Case 1: Fetching specific history for the "View" Sheet
      // Maps to Python: /api/auth/teacher/location/<id>
      backendUrl = `${API_URL}/auth/teacher/location/${teacherId}`
    } else {
      // Case 2: Fetching the main table list
      // Maps to Python: /api/auth/teacher-logs?page=1...
      backendUrl = `${API_URL}/auth/teacher-logs?${searchParams.toString()}`
    }

    // --- SHARED FETCH LOGIC ---
    const res = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(authHeader && { Authorization: authHeader }),
      },
      cache: "no-store",
    })

    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "Failed to fetch from backend" },
        { status: res.status }
      )
    }

    return NextResponse.json(data)
    
  } catch (error) {
    console.error("Teacher IP Proxy Error:", error)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    )
  }
}