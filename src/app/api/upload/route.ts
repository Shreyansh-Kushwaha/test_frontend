import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

import { API_URL } from "@/config/apiUrl"

export async function POST(request: NextRequest) {
  try {
    // Prefer Authorization header (for public teacher-form links),
    // fallback to auth token from cookies (server-side).
    const incomingAuthHeader = request.headers.get("authorization") ?? ""

    // Get auth token from cookies (server-side)
    const cookieStore = await cookies()
    const token = cookieStore.get("auth_token")?.value ?? ""
    const tokenType = cookieStore.get("auth_token_type")?.value ?? "Bearer"
    const cookieAuthHeader = token ? `${tokenType} ${token}` : ""
    const authHeader = incomingAuthHeader || cookieAuthHeader || undefined

    // Add trailing slash to avoid redirect which loses FormData body
    const backendUrl = `${API_URL}/upload/`
    const incomingFormData = await request.formData()
    const formData = new FormData()

    console.log("[Upload API] Request received:", {
      backendUrl,
      hasAuth: !!authHeader,
      formDataKeys: Array.from(incomingFormData.keys()),
    })

    // Forward all form data entries to the backend
    for (const [key, value] of incomingFormData.entries()) {
      if (value instanceof File) {
        formData.append(key, value, value.name)
        console.log("[Upload API] File:", { key, fileName: value.name, size: value.size })
      } else {
        formData.append(key, value.toString())
      }
    }

    console.log("[Upload API] Sending request to backend:", backendUrl)

    // Create abort controller for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000) // 60 second timeout

    try {
      const backendResponse = await fetch(backendUrl, {
        method: "POST",
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
          // Don't set Content-Type - let fetch set it automatically with boundary
        },
        body: formData,
        redirect: "manual", // Prevent automatic redirects that lose the body
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      console.log("[Upload API] Backend response:", {
        status: backendResponse.status,
        statusText: backendResponse.statusText,
      })

      // Handle redirect manually if needed
      if (backendResponse.status >= 300 && backendResponse.status < 400) {
        const location = backendResponse.headers.get("location")
        if (location) {
          const redirectUrl = location.startsWith("http") 
            ? location 
            : `${API_URL}${location}`

          const redirectResponse = await fetch(redirectUrl, {
            method: "POST",
            headers: {
              ...(authHeader ? { Authorization: authHeader } : {}),
            },
            body: formData,
          })

          const bodyText = await redirectResponse.text()
          const contentType =
            redirectResponse.headers.get("content-type") ?? "application/json"

          return new NextResponse(bodyText, {
            status: redirectResponse.status,
            headers: {
              "Content-Type": contentType,
            },
          })
        }
      }

      const bodyText = await backendResponse.text()
      const contentType =
        backendResponse.headers.get("content-type") ?? "application/json"

      return new NextResponse(bodyText, {
        status: backendResponse.status,
        headers: {
          "Content-Type": contentType,
        },
      })
    } catch (fetchError) {
      clearTimeout(timeoutId)
      if (fetchError instanceof Error && fetchError.name === "AbortError") {
        throw new Error("Upload request timed out after 60 seconds")
      }
      throw fetchError
    }
  } catch (error) {
    console.error("[Upload API] Error:", error)
    console.error("[Upload API] Error details:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
      cause: error instanceof Error ? error.cause : undefined,
    })

    // Provide more specific error messages
    let errorMessage = "Unable to upload file. Please try again later."
    if (error instanceof Error) {
      if (error.name === "AbortError" || error.message.includes("timeout")) {
        errorMessage = "Upload timed out. The file may be too large or the server is not responding."
      } else if (error.message.includes("ECONNABORTED") || error.message.includes("ECONNREFUSED")) {
        errorMessage = "Connection to server failed. Please check if the backend server is running."
      } else if (error.message.includes("fetch failed")) {
        errorMessage = "Failed to connect to the server. Please check your network connection."
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

// export const config = {
//   api: {
//     bodyParser: false, // disables 1MB limit
//   },
// };
