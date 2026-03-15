"use client"
import * as React from "react"
// ... (imports remain the same)
import { usePathname, useRouter } from "next/navigation"
import {
  IconFolder,
  IconFolderFilled,
  IconFileTypePpt,
  IconFileTypePdf,
  IconFileTypeDoc,
  IconFileTypeXls,
  IconUpload,
  IconPlus,
  IconHome,
  IconDots,
  IconEdit,
  IconTrash,
  IconX,
  IconLoader2,
  IconShare,
  IconSearch,
  IconUsers,
  IconSchool,
  IconEye,
  IconExternalLink,
  IconLink, // Added for the link icon if needed, though we will use PPT icon
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
// ... (rest of imports)
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { toast } from "react-hot-toast"
import {
  createFolder,
  renameFolder,
  deleteFolder,
  listAllFolders,
  deleteFile,
  uploadFileWithProgress,
  getFolderContents,
  updateFile,
  getFile,
  getFolder,
  assignFolder,
  createFile,
  type Folder as FolderType,
  type CurriculumFile,
  type FileType as FileTypeEnum,
  type CreateFilePayload,
  type UploadResponse,
} from "@/services/curriculumService"
import { fetchSimplifiedTeachers } from "@/services/teacherService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import Cookies from "js-cookie"

// ... (Types and BreadcrumbNav component remain the same)

// Types
type FolderItem = {
  id: string
  name: string
  type: "folder"
  createdAt: string
  updatedAt: string
  assignedTo?: string[]
  assignedCount?: number
  isCreating?: boolean 
}

type FileItem = {
  id: string
  name: string
  type: FileTypeEnum
  size?: string
  canvaLink?: string
  previewLink?: string
  fileUrl?: string
  createdAt: string
  updatedAt: string
  isUploading?: boolean 
}

type Item = FolderItem | FileItem

function BreadcrumbNav({ 
  breadcrumbPath,
  onHomeClick,
  onBreadcrumbClick
}: { 
  breadcrumbPath: BreadcrumbItem[]
  onHomeClick: () => void
  onBreadcrumbClick: (index: number) => void
}) {
  return (
    <Breadcrumb className="my-2">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink
            asChild
            onClick={onHomeClick}
            className="flex items-center gap-1 cursor-pointer"
          >
            <a>
              <span>Curriculum Management</span>
            </a>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {breadcrumbPath.map((folder, index) => (
          <React.Fragment key={folder.id}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {index === breadcrumbPath.length - 1 ? (
                <BreadcrumbPage className="capitalize hover:underline text-blue-500 font-semibold ">{folder.name}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink
                  asChild
                  onClick={() => onBreadcrumbClick(index)}
                  className="cursor-pointer font-medium capitalize"
                >
                  <a className="hover:underline font-semibold">{folder.name}</a>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

const CURRENT_FOLDER_ID_KEY = "curriculum_current_folder_id"

function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes"

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"]

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i]
}
const BREADCRUMB_PATH_KEY = "curriculum_breadcrumb_path"

type BreadcrumbItem = {
  id: string
  name: string
}

export function CurriculumManagement() {
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Track if component has mounted (for hydration safety)
  const [hasMounted, setHasMounted] = React.useState(false)

  // State for items (folders and files)
  const [items, setItems] = React.useState<Item[]>([])
  const [loading, setLoading] = React.useState(true)
  const [currentFolderId, setCurrentFolderId] = React.useState<string | null>(null)
  const [breadcrumbPath, setBreadcrumbPath] = React.useState<BreadcrumbItem[]>([])

  // Load from localStorage after mount
  React.useEffect(() => {
    const storedFolderId = localStorage.getItem(CURRENT_FOLDER_ID_KEY) || null
    const storedBreadcrumb = localStorage.getItem(BREADCRUMB_PATH_KEY)

    if (storedFolderId) {
      setCurrentFolderId(storedFolderId)
    }

    if (storedBreadcrumb) {
      try {
        setBreadcrumbPath(JSON.parse(storedBreadcrumb))
      } catch {
        setBreadcrumbPath([])
      }
    }

    setHasMounted(true)
  }, [])

  const [isNewFolderDialogOpen, setIsNewFolderDialogOpen] = React.useState(false)
  const [newFolderName, setNewFolderName] = React.useState("")
  const [creatingFolderIds, setCreatingFolderIds] = React.useState<Set<string>>(new Set())
  const [uploadingFileIds, setUploadingFileIds] = React.useState<Set<string>>(new Set())

  const [isUploadDialogOpen, setIsUploadDialogOpen] = React.useState(false)
  // NEW STATE: We need a name for the item since we aren't uploading a file
  const [itemName, setItemName] = React.useState("") 

  const [selectedFile, setSelectedFile] = React.useState<globalThis.File | null>(null)
  const [canvaLink, setCanvaLink] = React.useState("")
  const [previewLink, setPreviewLink] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [itemToDelete, setItemToDelete] = React.useState<{ id: string; name: string; type: "folder" | "file" } | null>(null)
  const [isRenameDialogOpen, setIsRenameDialogOpen] = React.useState(false)
  const [itemToRename, setItemToRename] = React.useState<{ id: string; name: string; type: "folder" | "file" } | null>(null)
  const [renameValue, setRenameValue] = React.useState("")
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isRenaming, setIsRenaming] = React.useState(false)
  const [isShareDialogOpen, setIsShareDialogOpen] = React.useState(false)
  const [fileToShare, setFileToShare] = React.useState<{ id: string; name: string } | null>(null)
  const [folderToShare, setFolderToShare] = React.useState<{ id: string; name: string } | null>(null)
  const [fileDetails, setFileDetails] = React.useState<CurriculumFile | null>(null)
  const [folderDetails, setFolderDetails] = React.useState<FolderType | null>(null)
  const [teachers, setTeachers] = React.useState<Array<{ id: string; name: string; email: string }>>([])
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [selectedUserIds, setSelectedUserIds] = React.useState<Set<string>>(new Set())
  const [isLoadingShareData, setIsLoadingShareData] = React.useState(false)
  const [isSavingShare, setIsSavingShare] = React.useState(false)
  const [isAssignedListDialogOpen, setIsAssignedListDialogOpen] = React.useState(false)
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null)
  const [shareViewType, setShareViewType] = React.useState<"teachers" | "members">("teachers")
  const [shareSearchQuery, setShareSearchQuery] = React.useState("")
  const [isViewDialogOpen, setIsViewDialogOpen] = React.useState(false)
  const [fileToView, setFileToView] = React.useState<FileItem | null>(null)
  const [fileDetailsForView, setFileDetailsForView] = React.useState<CurriculumFile | null>(null)
  const [isLoadingFileDetails, setIsLoadingFileDetails] = React.useState(false)
  const [isEditMode, setIsEditMode] = React.useState(false)
  const [editPreviewLink, setEditPreviewLink] = React.useState("")
  const [editCanvaLink, setEditCanvaLink] = React.useState("")
  const [isSavingLinks, setIsSavingLinks] = React.useState(false)

  // Upload progress state
  const [uploadProgress, setUploadProgress] = React.useState<{
    loaded: number
    total: number
    percentage: number
  } | null>(null)
  const [uploadedFileUrl, setUploadedFileUrl] = React.useState<string | null>(null)
  const [uploadedFilename, setUploadedFilename] = React.useState<string | null>(null)
  const [isFileUploading, setIsFileUploading] = React.useState(false)

  // ... (loadItems and useEffects remain the same)
  // Load items for current folder
  const loadItems = React.useCallback(async () => {
    try {
      setLoading(true)

      if (currentFolderId) {
        // Inside folder - use contents API
        const contentsResponse = await getFolderContents(currentFolderId)

        // Update breadcrumb path - ensure current folder is at the end with correct name
        const folderName = contentsResponse.folder?.folder_name || ""
        setBreadcrumbPath((prev) => {
          // Check if current folder is already in path
          const existingIndex = prev.findIndex((item) => item.id === currentFolderId)
          if (existingIndex >= 0) {
            // Update name if different, and remove everything after this folder
            const updated = [...prev.slice(0, existingIndex + 1)]
            updated[existingIndex] = { id: currentFolderId, name: folderName }
            return updated
          } else {
            // Add to end if not in path
            return [...prev, { id: currentFolderId, name: folderName }]
          }
        })

        // Convert to component format
        const folderItems: FolderItem[] = (contentsResponse.subfolders || []).map((folder: FolderType) => ({
          id: folder.id,
          name: folder.folder_name,
          type: "folder" as const,
          createdAt: folder.created_at,
          updatedAt: folder.updated_at,
          assignedTo: folder.assigned_to || [],
          assignedCount: (folder.assigned_to || []).length,
        }))

        const fileItems: FileItem[] = (contentsResponse.files || []).map((file: CurriculumFile) => ({
          id: file.id,
          name: file.original_name || file.name,
          type: file.file_type as FileTypeEnum,
          size: `${(file.file_size / 1024 / 1024).toFixed(2)} MB`,
          canvaLink: file.canva_link || undefined,
          previewLink: file.preview_link || undefined,
          fileUrl: file.file_url || undefined,
          createdAt: file.created_at,
          updatedAt: file.updated_at,
        }))

        setItems([...folderItems, ...fileItems])
      } else {
        // Root - use /folders/all API
        const foldersResponse = await listAllFolders({ page: 1, limit: 100 })

        // Clear breadcrumb path for root
        setBreadcrumbPath([])

        // Convert to component format (only folders at root)
        const folderItems: FolderItem[] = (foldersResponse.folders || []).map((folder) => ({
          id: folder.id,
          name: folder.folder_name,
          type: "folder" as const,
          createdAt: folder.created_at,
          updatedAt: folder.updated_at,
          assignedTo: folder.assigned_to || [],
          assignedCount: (folder.assigned_to || []).length,
        }))

        setItems(folderItems)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load items"
      toast.error(message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [currentFolderId])

  // Update localStorage when currentFolderId or breadcrumbPath changes
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      if (currentFolderId) {
        localStorage.setItem(CURRENT_FOLDER_ID_KEY, currentFolderId)
      } else {
        localStorage.removeItem(CURRENT_FOLDER_ID_KEY)
      }
      localStorage.setItem(BREADCRUMB_PATH_KEY, JSON.stringify(breadcrumbPath))
    }
  }, [currentFolderId, breadcrumbPath])

  React.useEffect(() => {
    // Only load items after component has mounted and localStorage has been read
    if (hasMounted) {
      void loadItems()
    }
  }, [loadItems, hasMounted])

  const handleCreateFolder = async () => {
    // ... (logic remains same)
    if (!newFolderName.trim()) return

    const folderName = newFolderName.trim()
    const tempFolderId = `temp-folder-${Date.now()}`

    // Create optimistic preview
    const optimisticFolder: FolderItem = {
      id: tempFolderId,
      name: folderName,
      type: "folder",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedTo: [],
      assignedCount: 0,
      isCreating: true,
    }

    // Add optimistic folder to UI immediately
    setItems((prev) => [...prev, optimisticFolder])
    setCreatingFolderIds((prev) => new Set(prev).add(tempFolderId))

    // Close modal immediately
    setNewFolderName("")
    setIsNewFolderDialogOpen(false)

    try {
      const response = await createFolder({
        folder_name: folderName,
        parent_folder_id: currentFolderId || null, 
      })
      if (response.success && response.folder) {
        // Replace optimistic folder with real folder
        setItems((prev) =>
          prev.map((item) =>
            item.id === tempFolderId
              ? {
                  id: response.folder!.id,
                  name: response.folder!.folder_name,
                  type: "folder" as const,
                  createdAt: response.folder!.created_at,
                  updatedAt: response.folder!.updated_at,
                }
              : item
          )
        )
        setCreatingFolderIds((prev) => {
          const newSet = new Set(prev)
          newSet.delete(tempFolderId)
          return newSet
        })
        toast.success("Folder created successfully!")
      }
    } catch (error) {
      // Remove optimistic folder on error
      setItems((prev) => prev.filter((item) => item.id !== tempFolderId))
      setCreatingFolderIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(tempFolderId)
        return newSet
      })
      const message = error instanceof Error ? error.message : "Failed to create folder"
      toast.error(message)
    }
  }

  const handleUploadPPT = () => {
    setIsUploadDialogOpen(true)
  }

  // Get file type from filename
  const getFileType = (filename: string): FileTypeEnum => {
    const lower = filename.toLowerCase()
    if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "ppt"
    if (lower.endsWith(".pdf")) return "pdf"
    if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "word"
    if (lower.endsWith(".xls") || lower.endsWith(".xlsx") || lower.endsWith(".csv")) return "excel"
    return "ppt" // default
  }

  // Get icon component for file type
  const getFileIcon = (fileType: FileTypeEnum) => {
    switch (fileType) {
      case "ppt":
        return <IconFileTypePpt className="h-16 w-16 text-orange-500" />
      case "pdf":
        return <IconFileTypePdf className="h-16 w-16 text-red-500" />
      case "word":
        return <IconFileTypeDoc className="h-16 w-16 text-blue-500" />
      case "excel":
        return <IconFileTypeXls className="h-16 w-16 text-green-500" />
      default:
        return <IconFileTypePpt className="h-16 w-16 text-orange-500" />
    }
  }

  // Get small icon component for file type (for upload dialog)
  const getFileIconSmall = (fileType: FileTypeEnum) => {
    switch (fileType) {
      case "ppt":
        return <IconFileTypePpt className="h-8 w-8 text-orange-500" />
      case "pdf":
        return <IconFileTypePdf className="h-8 w-8 text-red-500" />
      case "word":
        return <IconFileTypeDoc className="h-8 w-8 text-blue-500" />
      case "excel":
        return <IconFileTypeXls className="h-8 w-8 text-green-500" />
      default:
        return <IconFileTypePpt className="h-8 w-8 text-orange-500" />
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Prevent multiple uploads - guard against double triggers
    if (isFileUploading || selectedFile) {
      return
    }

    // Validate file type
    const validExtensions = [".ppt", ".pptx", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv"]
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase()

    if (!validExtensions.includes(fileExtension)) {
      toast.error("Please upload a PPT, PDF, Word, Excel, or CSV file")
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      return
    }

    // Set state first to prevent double triggers
    setIsFileUploading(true)
    setSelectedFile(file)
    setUploadProgress({ loaded: 0, total: file.size, percentage: 0 })
    setUploadedFileUrl(null)
    setUploadedFilename(null)

    // Set item name automatically to file name if empty
    if (!itemName.trim()) {
      setItemName(file.name.split('.').slice(0, -1).join('.'))
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }

    try {
      const response = await uploadFileWithProgress(file, (progress) => {
        setUploadProgress(progress)
      })

      if (response.success && response.upload?.file_url) {
        setUploadedFileUrl(response.upload.file_url)
        setUploadedFilename(response.upload.filename || file.name)
        setUploadProgress({ loaded: file.size, total: file.size, percentage: 100 })
        toast.success("File uploaded! Add links and click Create to finish.")
      } else {
        throw new Error(response.message || "Upload failed")
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload file"
      toast.error(message)
      setSelectedFile(null)
      setUploadProgress(null)
    } finally {
      setIsFileUploading(false)
    }
  }

  const handleUploadSubmit = async () => {
    // Check if name is provided
    if (!itemName.trim()) {
        toast.error("Please enter a name for the file/link")
        return
    }

    setIsUploading(true)

    const canvaLinkValue = canvaLink.trim()
    const previewLinkValue = previewLink.trim()
    const tempFileId = `temp-file-${Date.now()}`

    // Force type to PPT so it looks like a file in the UI, or real type if file uploaded
    const fileType = selectedFile ? getFileType(selectedFile.name) : "ppt" 

    // Create optimistic preview
    const optimisticFile: FileItem = {
      id: tempFileId,
      name: itemName, 
      type: fileType,
      size: selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` : "0 MB", 
      canvaLink: canvaLinkValue || undefined,
      previewLink: previewLinkValue || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isUploading: true,
    }

    // Add optimistic file to UI immediately
    setItems((prev) => [...prev, optimisticFile])
    setUploadingFileIds((prev) => new Set(prev).add(tempFileId))

    // Save variables for payload before resetting state
    const currentSelectedFile = selectedFile
    const currentUploadedUrl = uploadedFileUrl
    const currentUploadedName = uploadedFilename

    // Close modal immediately and reset state
    setSelectedFile(null)
    setCanvaLink("")
    setPreviewLink("")
    setItemName("") 
    setUploadProgress(null)
    setUploadedFileUrl(null)
    setUploadedFilename(null)
    setIsUploadDialogOpen(false)

    try {
      const folderId = currentFolderId || null
      const fileExtension = currentSelectedFile ? currentSelectedFile.name.split('.').pop()?.toLowerCase() || "pptx" : "pptx"
      const originalName = currentUploadedName || itemName

      // Create the file record
      const createFilePayload: CreateFilePayload = {
        name: itemName,
        original_name: originalName,
        file_extension: fileExtension,
        // FIX: Use real size and URL if a file was actually uploaded
        file_size: currentSelectedFile ? currentSelectedFile.size : 0, 
        file_url: currentUploadedUrl || "https://placeholder.com/no-file-uploaded", 
        folder_id: folderId,
      }

      // Add links if provided
      if (canvaLinkValue) {
        createFilePayload.canva_link = canvaLinkValue
      }
      if (previewLinkValue) {
        createFilePayload.preview_link = previewLinkValue
      }

      const createResponse = await createFile(createFilePayload)

      if (createResponse.success && createResponse.file) {
        // Replace optimistic file with real file
        setItems((prev) =>
          prev.map((item) =>
            item.id === tempFileId
              ? {
                  id: createResponse.file!.id,
                  name: createResponse.file!.original_name || createResponse.file!.name,
                  type: createResponse.file!.file_type as FileTypeEnum,
                  size: `${(createResponse.file!.file_size / 1024 / 1024).toFixed(2)} MB`,
                  canvaLink: createResponse.file!.canva_link || undefined,
                  previewLink: createResponse.file!.preview_link || undefined,
                  fileUrl: createResponse.file!.file_url || undefined,
                  createdAt: createResponse.file!.created_at,
                  updatedAt: createResponse.file!.updated_at,
                }
              : item
          )
        )
        setUploadingFileIds((prev) => {
          const newSet = new Set(prev)
          newSet.delete(tempFileId)
          return newSet
        })

        toast.success("File created successfully!")
      } else {
        throw new Error("Failed to create file record")
      }
    } catch (error) {
      // Remove optimistic file on error
      setItems((prev) => prev.filter((item) => item.id !== tempFileId))
      setUploadingFileIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(tempFileId)
        return newSet
      })
      const message = error instanceof Error ? error.message : "Failed to create file"
      toast.error(message)
    } finally {
      setIsUploading(false)
    }
  }

  const handleCloseUploadDialog = () => {
    // Don't allow closing while file is actively uploading
    if (isFileUploading || isUploading) {
      return
    }

    setSelectedFile(null)
    setCanvaLink("")
    setPreviewLink("")
    setItemName("") // Reset Name
    setUploadProgress(null)
    setUploadedFileUrl(null)
    setUploadedFilename(null)
    setIsUploadDialogOpen(false)
  }

  const handleItemClick = (item: Item) => {
    // ... (logic remains same)
    if (item.type === "folder") {
      setBreadcrumbPath((prev) => {
        const filtered = prev.filter((folder) => folder.id !== item.id)
        return [...filtered, { id: item.id, name: item.name }]
      })
      setCurrentFolderId(item.id)
    } else {
      const fileItem = items.find((i) => i.id === item.id && i.type !== "folder") as FileItem | undefined
      if (fileItem) {
        window.open(fileItem.previewLink || "#", "_blank")
      }
    }
  }

  const handleViewClick = async (item: FileItem) => {
    // ... (logic remains same)
    setFileToView(item)
    setIsViewDialogOpen(true)
    setIsLoadingFileDetails(true)
    setFileDetailsForView(null)

    try {
      const fileResponse = await getFile(item.id)
      const fileData = (fileResponse as any).file
      if (fileData) {
        setFileDetailsForView(fileData)
        setEditPreviewLink(fileData.preview_link || "")
        setEditCanvaLink(fileData.canva_link || "")
        const hasNoLinks = !fileData.preview_link && !fileData.canva_link
        setIsEditMode(hasNoLinks)
        setFileToView({
          ...item,
          canvaLink: fileData.canva_link || item.canvaLink,
          previewLink: fileData.preview_link || item.previewLink,
          fileUrl: fileData.file_url,
        })
      }
    } catch (error) {
      console.error("Failed to fetch file details:", error)
      toast.error("Failed to load file details")
    } finally {
      setIsLoadingFileDetails(false)
    }
  }

  const handleSaveLinks = async () => {
    // ... (logic remains same)
    if (!fileToView || !fileDetailsForView) return

    setIsSavingLinks(true)
    try {
      const trimmedPreviewLink = editPreviewLink.trim()
      const trimmedCanvaLink = editCanvaLink.trim()

      if (!trimmedPreviewLink && !trimmedCanvaLink) {
        toast.error("Please enter at least one link to save")
        setIsSavingLinks(false)
        return
      }

      const payload: Record<string, string> = {}

      if (trimmedPreviewLink) {
        payload.preview_link = trimmedPreviewLink
      }
      if (trimmedCanvaLink) {
        payload.canva_link = trimmedCanvaLink
      }

      console.log("[CurriculumManagement] Updating file:", {
        fileId: fileToView.id,
        payload,
      })

      await updateFile(fileToView.id, payload)

      const updatedFile = {
        ...fileDetailsForView,
        preview_link: editPreviewLink.trim() || null,
        canva_link: editCanvaLink.trim() || null,
      }
      setFileDetailsForView(updatedFile)
      setFileToView({
        ...fileToView,
        previewLink: editPreviewLink.trim() || undefined,
        canvaLink: editCanvaLink.trim() || undefined,
      })

      setIsEditMode(false)
      toast.success("File links updated successfully!")
      void loadItems()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update file links"
      toast.error(message)
    } finally {
      setIsSavingLinks(false)
    }
  }

  const handleHomeClick = () => {
    // ... (logic remains same)
    setCurrentFolderId(null)
    setBreadcrumbPath([])
  }

  const handleBreadcrumbClick = (index: number) => {
    // ... (logic remains same)
    const targetFolder = breadcrumbPath[index]
    if (targetFolder) {
      setBreadcrumbPath((prev) => prev.slice(0, index + 1))
      setCurrentFolderId(targetFolder.id)
    }
  }

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const userId = Cookies.get("auth_user_id")
      setCurrentUserId(userId || null)
    }
  }, [])

  const handleShareClick = async (item: FileItem | FolderItem) => {
    // ... (share logic remains same)
    if (item.type === "folder") {
      setFolderToShare({ id: item.id, name: item.name })
      setFileToShare(null)
    } else {
      setFileToShare({ id: item.id, name: item.name })
      setFolderToShare(null)
    }
    setIsShareDialogOpen(true)
    setIsLoadingShareData(true)
    setFileDetails(null)
    setFolderDetails(null)
    setTeachers([])
    setUsers([])
    setSelectedUserIds(new Set())

    try {
      const token = Cookies.get("auth_token") || ""

      const itemPromise = item.type === "folder" 
        ? getFolderContents(item.id).then(res => ({ folder: res.folder }))
        : getFile(item.id)

      const [itemResponse, teachersResponse, usersResponse] = await Promise.all([
        itemPromise,
        fetchSimplifiedTeachers(token, "Bearer", { page: 1, limit: 1000 }),
        fetchUsers({ page: 1, limit: 1000 }, token, "Bearer"),
      ])

      if (item.type === "folder") {
        const folderData = (itemResponse as any).folder
        if (folderData) {
          setFolderDetails(folderData)
          const assignedTo = folderData.assigned_to || []
          setSelectedUserIds(new Set(assignedTo))
        }
      } else {
        const fileData = (itemResponse as any).file
        if (fileData) {
          setFileDetails(fileData)
          const assignedTo = fileData.assigned_to || []
          setSelectedUserIds(new Set(assignedTo))
        }
      }

      if (teachersResponse.data) {
        setTeachers(
          teachersResponse.data.map((t) => ({
            id: t._id,
            name: t.teacher_name,
            email: "",
          }))
        )
      }

      if (usersResponse.users) {
        setUsers(usersResponse.users)
      }
    } catch (error) {
      console.error("Error loading share data:", error)
      toast.error("Failed to load sharing data")
    } finally {
      setIsLoadingShareData(false)
    }
  }

  const handleShareSave = async () => {
    // ... (logic remains same)
    if (!fileToShare && !folderToShare) return
    if (fileToShare && !fileDetails) return
    if (folderToShare && !folderDetails) return

    setIsSavingShare(true)
    try {
      if (fileToShare && fileDetails) {
        await updateFile(fileToShare.id, {
          assigned_to: Array.from(selectedUserIds),
        })
        toast.success("File access updated successfully!")
      } else if (folderToShare && folderDetails) {
        await assignFolder(folderToShare.id, {
          assigned_to: Array.from(selectedUserIds),
        })
        toast.success("Folder access updated successfully!")
      }

      setIsShareDialogOpen(false)
      setFileToShare(null)
      setFolderToShare(null)
      setFileDetails(null)
      setFolderDetails(null)
      void loadItems()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update access"
      toast.error(message)
    } finally {
      setIsSavingShare(false)
    }
  }

  const toggleUserAccess = (userId: string) => {
    setSelectedUserIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(userId)) {
        newSet.delete(userId)
      } else {
        newSet.add(userId)
      }
      return newSet
    })
  }

  const getInitials = (name: string): string => {
    if (!name) return "U"
    const parts = name.trim().split(/\s+/).filter(Boolean)
    const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("")
    return initials || "U"
  }

  const filteredTeachers = React.useMemo(() => {
    if (!shareSearchQuery.trim()) return teachers
    const query = shareSearchQuery.toLowerCase()
    return teachers.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(query) ||
        teacher.email.toLowerCase().includes(query)
    )
  }, [teachers, shareSearchQuery])

  const filteredUsers = React.useMemo(() => {
    if (!shareSearchQuery.trim()) return users
    const query = shareSearchQuery.toLowerCase()
    return users.filter(
      (user) =>
        (user.full_name || user.user_name).toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    )
  }, [users, shareSearchQuery])

  const selectedCounts = React.useMemo(() => {
    let teacherCount = 0
    for (const t of teachers) {
      if (selectedUserIds.has(t.id)) teacherCount++
    }
    let memberCount = 0
    for (const u of users) {
      if (selectedUserIds.has(u.id)) memberCount++
    }
    return {
      teachers: teacherCount,
      members: memberCount,
      total: selectedUserIds.size,
    }
  }, [selectedUserIds, teachers, users])

  const assignedTeachersList = React.useMemo(() => {
    return teachers.filter((t) => selectedUserIds.has(t.id))
  }, [teachers, selectedUserIds])

  const assignedMembersList = React.useMemo(() => {
    return users.filter((u) => selectedUserIds.has(u.id))
  }, [users, selectedUserIds])

  const assignedPeopleList = React.useMemo(() => {
    const people: Array<{
      id: string
      name: string
      email?: string
      kind: "Teacher" | "Member"
    }> = []

    for (const t of assignedTeachersList) {
      people.push({
        id: t.id,
        name: t.name,
        email: t.email || undefined,
        kind: "Teacher",
      })
    }
    for (const u of assignedMembersList) {
      people.push({
        id: u.id,
        name: u.full_name || u.user_name,
        email: u.email || undefined,
        kind: "Member",
      })
    }

    // Stable display: sort by name
    return people.sort((a, b) => a.name.localeCompare(b.name))
  }, [assignedTeachersList, assignedMembersList])

  const handleDeleteClick = (item: Item) => {
    setItemToDelete({
      id: item.id,
      name: item.name,
      type: item.type === "folder" ? "folder" : "file",
    })
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    // ... (logic remains same)
    if (!itemToDelete) return

    setIsDeleting(true)
    try {
      if (itemToDelete.type === "folder") {
        await deleteFolder(itemToDelete.id)
        toast.success("Folder deleted successfully!")
      } else {
        await deleteFile(itemToDelete.id)
        toast.success("File deleted successfully!")
      }
      setIsDeleteDialogOpen(false)
      setItemToDelete(null)
      void loadItems() 
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete item"
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleRenameClick = (item: Item) => {
    setItemToRename({
      id: item.id,
      name: item.name,
      type: item.type === "folder" ? "folder" : "file",
    })
    setRenameValue(item.name)
    setIsRenameDialogOpen(true)
  }

  const handleRenameConfirm = async () => {
    // ... (logic remains same)
    if (!itemToRename || !renameValue.trim()) return

    setIsRenaming(true)
    try {
      if (itemToRename.type === "folder") {
        await renameFolder(itemToRename.id, { folder_name: renameValue.trim() })
        toast.success("Folder renamed successfully!")
      } else {
        await updateFile(itemToRename.id, { name: renameValue.trim() })
        toast.success("File renamed successfully!")
      }
      setIsRenameDialogOpen(false)
      setItemToRename(null)
      setRenameValue("")
      void loadItems() 
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to rename item"
      toast.error(message)
    } finally {
      setIsRenaming(false)
    }
  }

  if (!hasMounted) {
    // ... (skeleton remains same)
    return (
      <div className="flex flex-col h-full">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Curriculum Management</h1>
            <Skeleton className="h-6 w-48 mt-2" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header with buttons */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Curriculum Management</h1>
          <BreadcrumbNav 
            breadcrumbPath={breadcrumbPath}
            onHomeClick={handleHomeClick}
            onBreadcrumbClick={handleBreadcrumbClick}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsNewFolderDialogOpen(true)}
            variant="outline"
            className="gap-2"
            disabled={creatingFolderIds.size > 0 || uploadingFileIds.size > 0}
          >
            {creatingFolderIds.size > 0 ? (
              <>
                <IconLoader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <IconPlus className="h-4 w-4" />
                New Folder
              </>
            )}
          </Button>
          <Button
            onClick={handleUploadPPT}
            className="bg-black text-white gap-2"
            disabled={creatingFolderIds.size > 0 || uploadingFileIds.size > 0}
          >
            {uploadingFileIds.size > 0 ? (
              <>
                <IconLoader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <IconUpload className="h-4 w-4" />
                {/* Renaming for clarity in UI, though logic is changed */}
                Add File
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Grid View */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 p-2">
            {Array.from({ length: 12 }).map((_, index) => (
              <div
                key={`skeleton-${index}`}
                className="flex flex-col items-center p-4 rounded-lg border bg-card"
              >
                {/* Icon Skeleton */}
                <Skeleton className="h-16 w-16 rounded-lg mb-3" />
                {/* Name Skeleton */}
                <Skeleton className="h-4 w-24 mb-2" />
                {/* Size Skeleton (for files) */}
                {index % 3 === 0 && <Skeleton className="h-3 w-16" />}
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <IconFolder className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg">This folder is empty</p>
            <p className="text-muted-foreground text-sm mt-2">
              Create a new folder or add a file link to get started
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 p-2">
            {items.map((item) => {
              const isCreating = item.type === "folder" && item.isCreating
              const isUploadingFile = item.type !== "folder" && item.isUploading
              const isLoading = isCreating || isUploadingFile

              return (
                <div
                  key={item.id}
                  className={`group relative flex flex-col items-center p-4 rounded-lg border bg-card hover:shadow-lg transition-all cursor-pointer active:scale-95 ${
                    isLoading ? "opacity-50" : ""
                  }`}
                  onClick={() => !isLoading && handleItemClick(item)}
                >
                  {/* Icon */}
                  <div className="mb-3 relative">
                    {item.type === "folder" ? (
                      <IconFolderFilled className="h-16 w-16 text-yellow-500" />
                    ) : (
                      getFileIcon(item.type)
                    )}

                    {/* Spinner overlay for loading items */}
                    {isLoading && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    )}

                    {/* Actions dropdown - only show if not loading */}
                    {!isLoading && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="absolute -top-3 -right-15 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <IconDots className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {item.type !== "folder" && (
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                handleViewClick(item as FileItem)
                              }}
                            >
                              <IconEye className="h-4 w-4 mr-2" />
                              View
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleShareClick(item)
                            }}
                          >
                            <IconShare className="h-4 w-4 mr-2" />
                            Share
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRenameClick(item)
                            }}
                          >
                            <IconEdit className="h-4 w-4 mr-2" />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteClick(item)
                            }}
                            className="text-destructive focus:text-destructive"
                          >
                            <IconTrash className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {/* Name */}
                  <div className="w-full text-center">
                    <p className="text-sm font-medium line-clamp-2 wrap-break-word">
                      {item.name}
                    </p>
                    {item.type !== "folder" && item.size && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {/* {item.size}
                        {isUploadingFile && (
                          <span className="ml-2 text-primary">• Uploading...</span>
                        )} */}
                      </p>
                    )}
                    {isCreating && (
                      <p className="text-xs text-primary mt-1">• Creating...</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* New Folder Dialog */}
      <Dialog open={isNewFolderDialogOpen} onOpenChange={setIsNewFolderDialogOpen}>
        {/* ... (New Folder Dialog content remains same) */}
        <DialogContent className="md:max-w-md max-w-full">
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>
              Enter a name for the new folder.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCreateFolder()
                }
              }}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsNewFolderDialogOpen(false)
                setNewFolderName("")
              }}
              disabled={creatingFolderIds.size > 0}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateFolder} 
              disabled={!newFolderName.trim() || creatingFolderIds.size > 0}
            >
              {creatingFolderIds.size > 0 ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload File Dialog - MODIFIED */}
      <Dialog open={isUploadDialogOpen} onOpenChange={handleCloseUploadDialog}>
        <DialogContent className="md:max-w-lg max-w-full">
          <DialogHeader>
            <DialogTitle>Add File</DialogTitle>
            <DialogDescription>
              Create a file entry and add Canva and Preview links.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">

            {/* Added Name Input since we aren't uploading a file */}
            <div className="space-y-2">
                <Label htmlFor="item-name">Name *</Label>
                <Input
                    id="item-name"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Enter file name"
                    disabled={isUploading}
                    autoFocus
                />
            </div>

            {/* File Upload Section - UNCOMMENTED TO RESTORE PPT UPLOAD */}
            <div className="space-y-2">
              <Label>File *</Label>
              {selectedFile ? (
                <div className="p-4 border rounded-lg bg-accent/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        {getFileIconSmall(getFileType(selectedFile.name))}
                        {isFileUploading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded">
                            <IconLoader2 className="h-6 w-6 animate-spin text-primary" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium truncate max-w-[280px]">{selectedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatBytes(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    {!isFileUploading && !isUploading && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFile(null)
                          setUploadProgress(null)
                          setUploadedFileUrl(null)
                          setUploadedFilename(null)
                        }}
                        className="h-8 w-8 p-0"
                      >
                        <IconX className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {uploadProgress && (
                    <div className="space-y-2">
                      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                        <div 
                          className={`h-2.5 rounded-full transition-all duration-300 ${
                            uploadProgress.percentage === 100 
                            ? "bg-green-500" 
                            : "bg-primary"
                          }`}
                          style={{ width: `${uploadProgress.percentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-medium ${
                          uploadProgress.percentage === 100 
                          ? "text-green-600" 
                          : "text-primary"
                        }`}>
                          {isFileUploading ? (
                            <>
                              <IconLoader2 className="inline h-3 w-3 animate-spin mr-1" />
                              Uploading... {uploadProgress.percentage}%
                            </>
                          ) : uploadProgress.percentage === 100 ? (
                            "✓ Uploaded successfully"
                          ) : (
                            `${uploadProgress.percentage}%`
                          )}
                        </span>
                        <span className="text-muted-foreground">
                          {formatBytes(uploadProgress.loaded)} / {formatBytes(uploadProgress.total)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                >
                  <IconUpload className="h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium mb-1">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground">PPT, PDF, Word, Excel, or CSV files</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.csv"
                onChange={handleFileSelect}
                className="hidden"
                disabled={isFileUploading}
              />
            </div>

            {/* Canva Link */}
            <div className="space-y-2">
              <Label htmlFor="canva-link">Canva Link (Optional)</Label>
              <Input
                id="canva-link"
                type="url"
                value={canvaLink}
                onChange={(e) => setCanvaLink(e.target.value)}
                placeholder="https://canva.com/..."
                disabled={isFileUploading || isUploading}
              />
            </div>

            {/* Preview Link */}
            <div className="space-y-2">
              <Label htmlFor="preview-link">Preview Link (Optional)</Label>
              <Input
                id="preview-link"
                type="url"
                value={previewLink}
                onChange={(e) => setPreviewLink(e.target.value)}
                placeholder="https://..."
                disabled={isFileUploading || isUploading}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCloseUploadDialog}
              disabled={isFileUploading || isUploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUploadSubmit}
              disabled={!itemName.trim() || isFileUploading || isUploading} // Modified condition
              className="bg-black text-white"
            >
              {isUploading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : isFileUploading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <IconPlus className="mr-2 h-4 w-4" />
                  Create File
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={isDeleteDialogOpen} 
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open)
          if (!open) {
            setItemToDelete(null)
          }
        }}
      >
        {/* ... (Delete Dialog content remains same) */}
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete{" "}
              <strong>{itemToDelete?.name}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename Dialog */}
      <Dialog 
        open={isRenameDialogOpen} 
        onOpenChange={(open) => {
          setIsRenameDialogOpen(open)
          if (!open) {
            setItemToRename(null)
            setRenameValue("")
          }
        }}
      >
        {/* ... (Rename Dialog content remains same) */}
        <DialogContent className="md:max-w-md max-w-full">
          <DialogHeader>
            <DialogTitle>Rename {itemToRename?.type === "folder" ? "Folder" : "File"}</DialogTitle>
            <DialogDescription>
              Enter a new name for {itemToRename?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="Enter new name"
              onKeyDown={(e) => {
                if (e.key === "Enter" && renameValue.trim() && !isRenaming) {
                  void handleRenameConfirm()
                }
              }}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsRenameDialogOpen(false)
                setItemToRename(null)
                setRenameValue("")
              }}
              disabled={isRenaming}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRenameConfirm}
              disabled={!renameValue.trim() || isRenaming}
            >
              {isRenaming ? (
                <>
                  <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  Renaming...
                </>
              ) : (
                "Rename"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog
        open={isShareDialogOpen}
        onOpenChange={(open) => {
          if (!isSavingShare && !isLoadingShareData) {
            setIsShareDialogOpen(open)
            if (!open) {
              setFileToShare(null)
              setFolderToShare(null)
              setFileDetails(null)
              setFolderDetails(null)
              setTeachers([])
              setUsers([])
              setSelectedUserIds(new Set())
              setShareSearchQuery("")
              setShareViewType("teachers")
            }
          }
        }}
      >
         {/* ... (Share Dialog content remains same) */}
         <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col min-h-[500px]">
             {/* ... (header and body are same) ... */}
            <DialogHeader>
              <DialogTitle>Share '{fileToShare?.name || folderToShare?.name || ""}'</DialogTitle>
              <DialogDescription>
                Manage who has access to this {fileToShare ? "file" : "folder"}
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col gap-4 min-h-0">
              {isLoadingShareData ? (
                <div className="space-y-4 py-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <>
                  {/* Search Input */}
                  <div className="relative w-full">
                    <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email..."
                      value={shareSearchQuery}
                      onChange={(e) => setShareSearchQuery(e.target.value)}
                      className="pl-9 w-full"
                    />
                  </div>

                  {/* Tabs for Teachers/Members */}
                  <Tabs value={shareViewType} onValueChange={(v) => setShareViewType(v as "teachers" | "members")} className="flex-1 flex flex-col overflow-hidden min-h-0">
                    <div className="flex items-center gap-2">
                      <TabsList className="grid w-full grid-cols-2 flex-1">
                        <TabsTrigger value="teachers" className="gap-2">
                          <IconSchool className="h-4 w-4" />
                          Teachers
                        </TabsTrigger>
                        <TabsTrigger value="members" className="gap-2">
                          <IconUsers className="h-4 w-4" />
                          Members
                        </TabsTrigger>
                      </TabsList>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAssignedListDialogOpen(true)}
                        disabled={isLoadingShareData}
                      >
                        Assign ({selectedCounts.total})
                      </Button>
                    </div>

                    {/* Teachers Tab Content */}
                    <TabsContent value="teachers" className="mt-4 data-[state=active]:block data-[state=inactive]:hidden">
                      <ScrollArea className="h-[calc(80vh-280px)] w-full">
                        <div className="space-y-2 pr-4">
                          {filteredTeachers.length > 0 ? (
                            filteredTeachers.map((teacher) => {
                              const isSelected = selectedUserIds.has(teacher.id)
                              return (
                                <div
                                  key={teacher.id}
                                  className="flex items-center gap-4 p-3 rounded-md hover:bg-accent/50 transition-colors w-full"
                                >
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => toggleUserAccess(teacher.id)}
                                    className="h-5 w-5"
                                  />
                                  <Avatar className="h-10 w-10 shrink-0">
                                    <AvatarFallback className="text-sm">
                                      {getInitials(teacher.name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium truncate">{teacher.name}</span>
                                      {currentUserId === teacher.id && (
                                        <span className="text-xs text-muted-foreground shrink-0">(you)</span>
                                      )}
                                    </div>
                                    {teacher.email && (
                                      <p className="text-xs text-muted-foreground truncate">{teacher.email}</p>
                                    )}
                                  </div>
                                </div>
                              )
                            })
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <p>No teachers found</p>
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </TabsContent>

                    {/* Members Tab Content */}
                    <TabsContent value="members" className="mt-4 data-[state=active]:block data-[state=inactive]:hidden">
                      <ScrollArea className="h-[calc(80vh-280px)] w-full">
                        <div className="space-y-2 pr-4">
                          {filteredUsers.length > 0 ? (
                            filteredUsers.map((user) => {
                              const isSelected = selectedUserIds.has(user.id)
                              return (
                                <div
                                  key={user.id}
                                  className="flex items-center gap-4 p-3 rounded-md hover:bg-accent/50 transition-colors w-full"
                                >
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => toggleUserAccess(user.id)}
                                    className="h-5 w-5"
                                  />
                                  <Avatar className="h-10 w-10 shrink-0">
                                    <AvatarFallback className="text-sm">
                                      {getInitials(user.full_name || user.user_name)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium truncate">{user.full_name || user.user_name}</span>
                                      {currentUserId === user.id && (
                                        <span className="text-xs text-muted-foreground shrink-0">(you)</span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {user.email && (
                                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                      )}
                                      {user.designation && (
                                        <span className="text-xs text-muted-foreground shrink-0">• {user.designation}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )
                            })
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <p>No members found</p>
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </>
              )}
            </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (!isSavingShare && !isLoadingShareData) {
                  setIsShareDialogOpen(false)
                  setFileToShare(null)
                  setFolderToShare(null)
                  setFileDetails(null)
                  setFolderDetails(null)
                  setTeachers([])
                  setUsers([])
                  setSelectedUserIds(new Set())
                  setShareSearchQuery("")
                  setShareViewType("teachers")
                }
              }}
              disabled={isSavingShare || isLoadingShareData}
            >
              Cancel
            </Button>
            <Button
              onClick={handleShareSave}
              disabled={isSavingShare || isLoadingShareData}
            >
              {isSavingShare ? (
                <>
                  <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assigned People (View) Dialog */}
      <Dialog
        open={isAssignedListDialogOpen}
        onOpenChange={(open) => setIsAssignedListDialogOpen(open)}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col min-h-[420px]">
          <DialogHeader>
            <DialogTitle>Assigned People</DialogTitle>
            <DialogDescription>
              People currently assigned to this {fileToShare ? "file" : "folder"}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col gap-4 min-h-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Total: {assignedPeopleList.length}</Badge>
            </div>

            <ScrollArea className="h-[calc(80vh-260px)] w-full">
              <div className="space-y-2 pr-4">
                {assignedPeopleList.length > 0 ? (
                  assignedPeopleList.map((p) => (
                    <div
                      key={`${p.kind}-${p.id}`}
                      className="flex items-center gap-4 p-3 rounded-md hover:bg-accent/50 transition-colors w-full"
                    >
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback className="text-sm">
                          {getInitials(p.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{p.name}</span>
                          <Badge variant="outline" className="text-xs shrink-0">
                            {p.kind}
                          </Badge>
                        </div>
                        {p.email ? (
                          <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                        ) : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No one assigned</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignedListDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog
        open={isViewDialogOpen}
        onOpenChange={(open) => {
          setIsViewDialogOpen(open)
          if (!open) {
            setFileToView(null)
            setFileDetailsForView(null)
            setIsEditMode(false)
            setEditPreviewLink("")
            setEditCanvaLink("")
          }
        }}
      >
        {/* ... (View Dialog content remains same) */}
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>View File Links</DialogTitle>
                <DialogDescription>
                  Access links for {fileToView?.name || ""}
                </DialogDescription>
              </div>
              {fileDetailsForView && !isLoadingFileDetails && (
                <div className="flex items-center gap-2">
                  <Label htmlFor="edit-mode" className="text-sm cursor-pointer">Edit Mode</Label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEditMode}
                    onClick={() => setIsEditMode(!isEditMode)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      isEditMode ? "bg-primary" : "bg-input"
                    }`}
                  >
                    <span
                      className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform ${
                        isEditMode ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {isLoadingFileDetails ? (
              <div className="flex items-center justify-center py-8">
                <IconLoader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading file details...</span>
              </div>
            ) : fileDetailsForView ? (
              <>
                {/* File Preview - Clickable to open file - Modified to handle empty URL gracefully */}
                <div 
                  className="group relative border rounded-lg p-4 bg-accent/30 hover:bg-accent/60 cursor-pointer transition-all"
                  onClick={() => fileDetailsForView.file_url && window.open(fileDetailsForView.file_url, "_blank")}
                >
                  <div className="flex items-center gap-4">
                    <div className="shrink-0">
                      {getFileIconSmall(fileDetailsForView.file_type as FileTypeEnum)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {(fileDetailsForView.original_name || fileDetailsForView.name || "File")?.slice(0, 20)}</p>
                      {/* <p className="text-sm text-muted-foreground">
                        {formatBytes(fileDetailsForView.file_size)} • {fileDetailsForView.file_type?.toUpperCase()}
                      </p> */}
                    </div>
                    {fileDetailsForView.file_url && (
                        <div className="shrink-0 flex items-center gap-2 text-muted-foreground group-hover:text-primary transition-colors">
                        <span className="text-sm hidden sm:inline">Click to open file</span>
                        <IconExternalLink className="h-5 w-5" />
                        </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Preview Link</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={isEditMode ? editPreviewLink : (fileDetailsForView.preview_link || "")}
                      onChange={(e) => isEditMode && setEditPreviewLink(e.target.value)}
                      readOnly={!isEditMode}
                      className="flex-1"
                      placeholder="Enter preview link URL"
                    />
                    {!isEditMode && fileDetailsForView.preview_link && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 px-3"
                        onClick={() => window.open(fileDetailsForView.preview_link!, "_blank")}
                        title="Open in new tab"
                      >
                        <IconExternalLink className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Canva Link</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={isEditMode ? editCanvaLink : (fileDetailsForView.canva_link || "")}
                      onChange={(e) => isEditMode && setEditCanvaLink(e.target.value)}
                      readOnly={!isEditMode}
                      className="flex-1"
                      placeholder="Enter canva link URL"
                    />
                    {!isEditMode && fileDetailsForView.canva_link && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 px-3"
                        onClick={() => window.open(fileDetailsForView.canva_link!, "_blank")}
                        title="Open in new tab"
                      >
                        <IconExternalLink className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {!isEditMode && !fileDetailsForView.preview_link && !fileDetailsForView.canva_link && (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    No links available. Enable Edit Mode to add links.
                  </div>
                )}
              </>
            ) : fileToView ? (
              <div className="text-center py-8 text-muted-foreground">
                Failed to load file details
              </div>
            ) : null}
          </div>
          <DialogFooter>
            {isEditMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditMode(false)
                    // Reset to original values
                    if (fileDetailsForView) {
                      setEditPreviewLink(fileDetailsForView.preview_link || "")
                      setEditCanvaLink(fileDetailsForView.canva_link || "")
                    }
                  }}
                  disabled={isSavingLinks}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveLinks}
                  disabled={isSavingLinks}
                >
                  {isSavingLinks ? (
                    <>
                      <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setIsViewDialogOpen(false)
                  setFileToView(null)
                  setFileDetailsForView(null)
                  setIsEditMode(false)
                }}
              >
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}