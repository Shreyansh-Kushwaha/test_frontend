import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers";
import { API_URL } from "@/config/apiUrl";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params
    const { searchParams } = new URL(request.url)
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    // Note: API_URL already includes /api, so we use /files not /api/files
    let backendPath = "/files"
    
    if (path && path.length > 0) {
      backendPath = `/files/${path.join("/")}`
    }
    
    // Add query parameters
    const queryString = searchParams.toString()
    const backendUrl = `${API_URL}${backendPath}${queryString ? `?${queryString}` : ""}`
    
    console.log("[Curriculum Files API] GET Request:", {
      path: path,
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
    
    console.log("[Curriculum Files API] GET Response:", {
      status: response.status,
      success: data.success,
      dataKeys: Object.keys(data),
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] GET Error:", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params
    const body = await request.json()
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    // Note: API_URL already includes /api, so we use /files not /api/files
    let backendPath = "/files"
    
    if (path && path.length > 0) {
      backendPath = `/files/${path.join("/")}`
    }
    
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Files API] POST Request:", {
      path: path,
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
    
    console.log("[Curriculum Files API] POST Response:", {
      status: response.status,
      success: data.success,
      fileId: data.file?.id,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] POST Error:", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params
    const body = await request.json()
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    if (!path || path.length === 0) {
      return NextResponse.json({ success: false, message: "File ID is required" }, { status: 400 })
    }
    
    const fileId = path[0]
    const backendUrl = `${API_URL}/files/${fileId}`
    
    console.log("[Curriculum Files API] PUT Request:", {
      fileId,
      backendUrl,
      body: JSON.stringify(body),
      bodyKeys: Object.keys(body),
    })
    
    const response = await fetch(backendUrl, {
      method: "PUT",
      headers: {
        Authorization: `${tokenType} ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
    
    // Try to parse response as JSON, handle non-JSON responses
    const contentType = response.headers.get("content-type")
    let data
    
    if (contentType && contentType.includes("application/json")) {
      data = await response.json()
    } else {
      const text = await response.text()
      console.error("[Curriculum Files API] Non-JSON response:", text)
      data = { success: false, message: text || "Unknown error from backend" }
    }
    
    console.log("[Curriculum Files API] PUT Response:", {
      status: response.status,
      success: data.success,
      message: data.message,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] PUT Error:", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params
    
    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    
    // Build the backend URL
    if (!path || path.length === 0) {
      return NextResponse.json({ success: false, message: "File ID is required" }, { status: 400 })
    }
    
      const backendPath = `/files/${path.join("/")}`
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Files API] DELETE Request:", {
      path: path,
      backendUrl,
    })
    
    const response = await fetch(backendUrl, {
      method: "DELETE",
      headers: {
        Authorization: `${tokenType} ${token}`,
        "Content-Type": "application/json",
      },
    })
    
    const data = await response.json()
    
    console.log("[Curriculum Files API] DELETE Response:", {
      status: response.status,
      success: data.success,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Files API] DELETE Error:", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

