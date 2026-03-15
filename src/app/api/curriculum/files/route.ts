import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { API_URL } from "@/config/apiUrl"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    // Note: API_URL already includes /api, so we use /files not /api/files
    const backendPath = "/files/"
    
    // Add query parameters
    const queryString = searchParams.toString()
    const backendUrl = `${API_URL}${backendPath}${queryString ? `?${queryString}` : ""}`
    
    console.log("[Curriculum Files API] GET Request (root):", {
      backendUrl,
      queryParams: Object.fromEntries(searchParams.entries()),
    })
    
    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        Authorization: `${tokenType} ${token}`,
        "Content-Type": "application/json",
      },
    })
    
    const data = await response.json()
    
    console.log("[Curriculum Files API] GET Response (root):", {
      status: response.status,
      success: data.success,
      filesCount: data.files?.length || 0,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] GET Error (root):", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    // Note: API_URL already includes /api, so we use /files not /api/files
    const backendPath = "/files/"
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Files API] POST Request (root):", {
      backendUrl,
      body,
    })
    
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        Authorization: `${tokenType} ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    
    console.log("[Curriculum Files API] POST Response (root):", {
      status: response.status,
      success: data.success,
      fileId: data.file?.id,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] POST Error (root):", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

