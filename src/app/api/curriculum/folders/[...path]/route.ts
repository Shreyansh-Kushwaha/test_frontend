import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { API_URL } from "@/config/apiUrl"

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
    // Note: API_URL already includes /api, so we use /folders not /api/folders
    let backendPath = "/folders"
    
    if (path && path.length > 0) {
      // Handle special routes
      if (path.includes("contents")) {
        // Path is like: ["692f5db96aa5fd32485ea734", "contents"]
        // Extract folder ID (first element before "contents")
        const contentsIndex = path.indexOf("contents")
        const folderId = path.slice(0, contentsIndex).join("/")
        backendPath = `/folders/${folderId}/contents`
      } else if (path.includes("files")) {
        // Path is like: ["692f5db96aa5fd32485ea734", "files"]
        // Extract folder ID (first element before "files")
        const filesIndex = path.indexOf("files")
        const folderId = path.slice(0, filesIndex).join("/")
        backendPath = `/folders/${folderId}/files`
      } else if (path[0] === "all") {
        // /folders/all
        backendPath = "/folders/all"
      } else {
        // /folders/{id} or /folders/{id}/rename
        const pathString = path.join("/")
        backendPath = `/folders/${pathString}`
      }
    }
    
    // Add query parameters
    const queryString = searchParams.toString()
    const backendUrl = `${API_URL}${backendPath}${queryString ? `?${queryString}` : ""}`
    
    console.log("[Curriculum Folders API] GET Request:", {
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
    
    console.log("[Curriculum Folders API] GET Response:", {
      status: response.status,
      success: data.success,
      dataKeys: Object.keys(data),
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Folders API] GET Error:", error)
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
    // Note: API_URL already includes /api, so we use /folders not /api/folders
    let backendPath = "/folders"
    
    if (path && path.length > 0) {
      backendPath = `/folders/${path.join("/")}`
    }
    
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Folders API] POST Request:", {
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
    
    console.log("[Curriculum Folders API] POST Response:", {
      status: response.status,
      success: data.success,
      folderId: data.folder?.id,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Folders API] POST Error:", error)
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
      return NextResponse.json({ success: false, message: "Folder ID is required" }, { status: 400 })
    }
    
    const pathString = path.join("/")
        let backendPath = `/folders/${pathString}`
    
    // Handle rename endpoint
    if (!pathString.includes("rename")) {
      backendPath = `${backendPath}/rename`
    }
    
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Folders API] PUT Request:", {
      path: path,
      backendUrl,
      body,
    })
    
    const response = await fetch(backendUrl, {
      method: "PUT",
      headers: {
        Authorization: `${tokenType} ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    
    console.log("[Curriculum Folders API] PUT Response:", {
      status: response.status,
      success: data.success,
      folderId: data.folder?.id,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Folders API] PUT Error:", error)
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
      return NextResponse.json({ success: false, message: "Folder ID is required" }, { status: 400 })
    }
    
      const backendPath = `/folders/${path.join("/")}`
    const backendUrl = `${API_URL}${backendPath}`
    
    console.log("[Curriculum Folders API] DELETE Request:", {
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
    
    console.log("[Curriculum Folders API] DELETE Response:", {
      status: response.status,
      success: data.success,
    })
    
    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("[Curriculum Folders API] DELETE Error:", error)
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

