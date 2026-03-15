import Cookies from "js-cookie"
import { API_URL } from "@/config/apiUrl"

// Types
export type FileType = "ppt" | "pdf" | "word" | "excel" | "other"

export type Folder = {
  id: string
  folder_name: string
  created_by: string
  parent_folder_id?: string | null
  assigned_to?: string[]
  created_at: string
  updated_at: string
}

export type CurriculumFile = {
  id: string
  name: string
  original_name: string
  file_type: FileType
  file_extension: string
  file_size: number
  file_url: string
  folder_id?: string | null
  assigned_to?: string[]
  canva_link?: string | null
  preview_link?: string | null
  created_at: string
  updated_at: string
}

export type CreateFolderPayload = {
  folder_name: string
  parent_folder_id?: string | null
}

export type RenameFolderPayload = {
  folder_name: string
}

export type CreateFilePayload = {
  name: string
  original_name: string
  file_extension: string
  file_size: number
  file_url: string
  folder_id?: string | null
  assigned_to?: string[]
  canva_link?: string | null
  preview_link?: string | null
}

export type UpdateFilePayload = {
  name?: string
  file_url?: string
  folder_id?: string | null
  assigned_to?: string[]
  canva_link?: string
  preview_link?: string
}

export type UploadFilePayload = {
  file: globalThis.File
  folder_id?: string | null
  assigned_to?: string[]
  // Note: canva_link and preview_link are not supported in upload API
  // They should be updated separately using updateFile after upload
}

export type PaginatedResponse<T> = {
  success: boolean
  data?: T[]
  folders?: T[]
  files?: T[]
  folder?: T
  file?: T
  pagination?: {
    page: number
    limit: number
    total: number
    total_pages: number
    count: number
    has_next: boolean
    has_prev: boolean
  }
  message?: string
  error?: {
    code: string
    message: string
    details?: any
  }
}

// Helper function to get auth headers (not needed for Next.js API routes)
// Auth is handled server-side in the API routes
function getAuthHeaders() {
  return {}
}

// Folder APIs

export async function createFolder(
  payload: CreateFolderPayload
): Promise<PaginatedResponse<Folder>> {
  const response = await fetch(`/api/curriculum/folders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to create folder")
  }

  return response.json()
}

export async function renameFolder(
  folderId: string,
  payload: RenameFolderPayload
): Promise<PaginatedResponse<Folder>> {
  const response = await fetch(`/api/curriculum/folders/${folderId}/rename`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to rename folder")
  }

  return response.json()
}

export async function deleteFolder(folderId: string): Promise<PaginatedResponse<Folder>> {
  const response = await fetch(`/api/curriculum/folders/${folderId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to delete folder")
  }

  return response.json()
}

export async function listFolders(params?: {
  page?: number
  limit?: number
  search?: string
  parent_folder_id?: string | null
}): Promise<PaginatedResponse<Folder>> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", String(params.page))
  if (params?.limit) queryParams.append("limit", String(params.limit))
  if (params?.search) queryParams.append("search", params.search)
  if (params?.parent_folder_id !== undefined) {
    if (params.parent_folder_id === null) {
      // Explicitly pass null to get root folders
      queryParams.append("parent_folder_id", "")
    } else if (params.parent_folder_id) {
      queryParams.append("parent_folder_id", params.parent_folder_id)
    }
  }

  const url = `/api/curriculum/folders?${queryParams.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to list folders")
  }

  return response.json()
}

export async function listAllFolders(params?: {
  page?: number
  limit?: number
  search?: string
}): Promise<PaginatedResponse<Folder>> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", String(params.page))
  if (params?.limit) queryParams.append("limit", String(params.limit))
  if (params?.search) queryParams.append("search", params.search)

  const url = `/api/curriculum/folders/all?${queryParams.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to list all folders")
  }

  return response.json()
}

export async function getFolder(folderId: string): Promise<PaginatedResponse<Folder>> {
  const response = await fetch(`/api/curriculum/folders/${folderId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to get folder")
  }

  return response.json()
}

export async function assignFolder(
  folderId: string,
  payload: { assigned_to: string[] }
): Promise<PaginatedResponse<Folder>> {
  const response = await fetch(`/api/curriculum/folders/${folderId}/assign`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to assign folder")
  }

  return response.json()
}

// File APIs

export async function createFile(
  payload: CreateFilePayload
): Promise<PaginatedResponse<CurriculumFile>> {
  const response = await fetch(`/api/curriculum/files`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to create file")
  }

  return response.json()
}

export async function updateFile(
  fileId: string,
  payload: UpdateFilePayload
): Promise<PaginatedResponse<CurriculumFile>> {
  const response = await fetch(`/api/curriculum/files/${fileId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to update file")
  }

  return response.json()
}

export async function deleteFile(fileId: string): Promise<PaginatedResponse<CurriculumFile>> {
  const response = await fetch(`/api/curriculum/files/${fileId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to delete file")
  }

  return response.json()
}

export async function listFiles(params?: {
  page?: number
  limit?: number
  folder_id?: string | null
  file_type?: FileType
  search?: string
}): Promise<PaginatedResponse<CurriculumFile>> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", String(params.page))
  if (params?.limit) queryParams.append("limit", String(params.limit))
  if (params?.folder_id !== undefined) {
    if (params.folder_id === null) {
      // Explicitly pass empty string for root files
      queryParams.append("folder_id", "")
    } else if (params.folder_id) {
      queryParams.append("folder_id", params.folder_id)
    }
  }
  if (params?.file_type) queryParams.append("file_type", params.file_type)
  if (params?.search) queryParams.append("search", params.search)

  const url = `/api/curriculum/files?${queryParams.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to list files")
  }

  return response.json()
}

export async function getFile(fileId: string): Promise<PaginatedResponse<CurriculumFile>> {
  const response = await fetch(`/api/curriculum/files/${fileId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to get file")
  }

  return response.json()
}

// Get files in a folder (including nested folders)
export async function getFolderFiles(
  folderId: string,
  params?: {
    page?: number
    limit?: number
    include_nested?: boolean
    file_type?: FileType
    search?: string
  }
): Promise<PaginatedResponse<CurriculumFile> & { folder?: Folder; include_nested?: boolean }> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", String(params.page))
  if (params?.limit) queryParams.append("limit", String(params.limit))
  if (params?.include_nested !== undefined) {
    queryParams.append("include_nested", String(params.include_nested))
  }
  if (params?.file_type) queryParams.append("file_type", params.file_type)
  if (params?.search) queryParams.append("search", params.search)

  const url = `/api/curriculum/folders/${folderId}/files?${queryParams.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to get folder files")
  }

  return response.json()
}

// Get folder contents (files + subfolders) - single API call
export async function getFolderContents(
  folderId: string,
  params?: {
    page?: number
    limit?: number
    file_type?: FileType
    search?: string
  }
): Promise<{
  success: boolean
  folder: Folder
  subfolders: Folder[]
  files: CurriculumFile[]
  counts: {
    subfolders: number
    files: number
    total: number
  }
  pagination?: {
    page: number
    limit: number
    total: number
    total_pages: number
    count: number
    has_next: boolean
    has_prev: boolean
  }
}> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", String(params.page))
  if (params?.limit) queryParams.append("limit", String(params.limit))
  if (params?.file_type) queryParams.append("file_type", params.file_type)
  if (params?.search) queryParams.append("search", params.search)

  const url = `/api/curriculum/folders/${folderId}/contents?${queryParams.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to get folder contents")
  }

  return response.json()
}

// Upload API

export type UploadResponse = {
  success: boolean
  upload?: {
    filename: string
    file_url: string
  }
  message?: string
}

export async function uploadFile(
  payload: UploadFilePayload
): Promise<UploadResponse> {
  const formData = new FormData()
  formData.append("file", payload.file)

  // Note: folder_id and assigned_to are not sent to upload API
  // They should be sent when creating the file record via createFile API

  const response = await fetch(`/api/upload`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to upload file")
  }

  return response.json()
}

// Upload progress callback type
export type UploadProgressCallback = (progress: {
  loaded: number
  total: number
  percentage: number
}) => void

// Upload file with progress tracking using XMLHttpRequest
// Makes direct request to backend to bypass Next.js API route size limits
export function uploadFileWithProgress(
  file: File,
  onProgress?: UploadProgressCallback
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    formData.append("file", file)

    const xhr = new XMLHttpRequest()
    
    // Track upload progress
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress({
          loaded: event.loaded,
          total: event.total,
          percentage: Math.round((event.loaded / event.total) * 100),
        })
      }
    })

    // Handle completion
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText) as UploadResponse
          resolve(response)
        } catch {
          reject(new Error("Invalid response from server"))
        }
      } else {
        try {
          const error = JSON.parse(xhr.responseText)
          reject(new Error(error.message || `Upload failed with status ${xhr.status}`))
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`))
        }
      }
    })

    // Handle errors
    xhr.addEventListener("error", () => {
      reject(new Error("Network error during upload"))
    })

    xhr.addEventListener("abort", () => {
      reject(new Error("Upload was cancelled"))
    })

    // Get auth token from cookies
    const token = Cookies.get("auth_token") || ""
    const tokenType = Cookies.get("auth_token_type") || "Bearer"
    
    // Make direct request to backend (bypasses Next.js API route size limits)
    xhr.open("POST", `${API_URL}/upload/`);
    console.log("Upload URL: ", `${API_URL}/upload/`);
    
    // Set authorization header
    if (token) {
      xhr.setRequestHeader("Authorization", `${tokenType} ${token}`)
    }

    xhr.send(formData)
  })
}

