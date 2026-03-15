"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconFile,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconInfoCircle,
  IconUpload,
  IconX,
  IconDatabase,
} from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import Cookies from "js-cookie"

import {
  type UploadLeadResponse,
  type CSVFile,
  uploadLeadsFile,
  getAllCSVFiles,
} from "@/services/leadsService"

export function ImportDataForm() {
  const router = useRouter()
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [country, setCountry] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [result, setResult] = React.useState<UploadLeadResponse | null>(null)
  const [isResultDialogOpen, setIsResultDialogOpen] = React.useState(false)
  const [isSheetOpen, setIsSheetOpen] = React.useState(false)
  const [csvFiles, setCsvFiles] = React.useState<CSVFile[]>([])
  const [isLoadingFiles, setIsLoadingFiles] = React.useState(false)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const resetSelectedFile = React.useCallback(() => {
    setSelectedFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  const clearAuthSession = React.useCallback(() => {
    const cookiesToRemove = [
      "auth_token",
      "auth_token_type",
      "auth_user",
      "auth_is_admin",
      "auth_is_manager",
      "auth_user_id",
      "auth_user_name",
      "auth_user_email",
      "auth_user_role",
    ]

    cookiesToRemove.forEach((cookieName) => {
      Cookies.remove(cookieName, { path: "/" })
    })
  }, [])

  const handleTokenExpiry = React.useCallback(
    (message: string) => {
      const normalized = message.toLowerCase()
      if (normalized.includes("token expire") || normalized.includes("token expired")) {
        clearAuthSession()
        toast.error("Session expired. Please sign in again.")
        router.replace("/auth/login")
        router.refresh()
        return true
      }
      return false
    },
    [clearAuthSession, router]
  )

  const handleFileSelect = (file: File) => {
    const validExtensions = [".csv", ".xlsx", ".xls"]
    const fileExtension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase()

    if (!validExtensions.includes(fileExtension)) {
      toast.error("Only CSV or Excel files are supported for lead imports.")
      return
    }

    setSelectedFile(file)
  }

  const handleFileInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleBrowseClick = () => {
    fileInputRef.current?.click()
  }

  const handleDownloadTemplate = (type: "csv" | "excel") => {
    toast.success(`Preparing ${type.toUpperCase()} template…`)

    const headers = [
      "Student Name",
      "Parent Name",
      "Email",
      "Phone",
      "Grade",
      "City",
      "School",
      "Stage",
      "Source",
    ]
    const csvContent = headers.join(",") + "\n"

    if (type === "csv") {
      const blob = new Blob([csvContent], { type: "text/csv" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "import_template.csv"
      a.click()
      window.URL.revokeObjectURL(url)
    } else {
      console.log("Excel template download (would use xlsx library)")
    }
  }

  const handleViewCSVFiles = async () => {
    const token = Cookies.get("auth_token")
    const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

    if (!token) {
      toast.error("Authentication token missing. Please sign in again.")
      router.replace("/auth/login")
      return
    }

    setIsSheetOpen(true)
    setIsLoadingFiles(true)

    try {
      const response = await getAllCSVFiles(token, tokenType)
      setCsvFiles(response.files || [])
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to fetch CSV files at the moment."
      if (!handleTokenExpiry(message)) {
        toast.error(message)
      }
    } finally {
      setIsLoadingFiles(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return dateString
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first.")
      return
    }
    if (!country) {
      toast.error("Please select a country.")
      return
    }

    const token = Cookies.get("auth_token")
    const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

    if (!token) {
      toast.error("Authentication token missing. Please sign in again.")
      router.replace("/auth/login")
      return
    }

    const formData = new FormData()
    formData.append("country", country)
    formData.append("file", selectedFile)

    setIsUploading(true)
    try {
      const response = await uploadLeadsFile(formData, token, tokenType)
      setResult(response)
      setIsResultDialogOpen(true)
      const message = response.message || "Upload completed."
      toast.success(message)
      resetSelectedFile()
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to upload leads at the moment."
      if (!handleTokenExpiry(message)) {
        toast.error(message)
      }
    } finally {
      setIsUploading(false)
    }
  }

  const renderFileIcon = React.useCallback((fileName: string) => {
    const extension = fileName
      .substring(fileName.lastIndexOf(".") + 1)
      .toLowerCase()

    if (["csv", "xls", "xlsx"].includes(extension)) {
      return <IconFileSpreadsheet className="relative h-16 w-16 text-green-600" />
    }

    if (extension === "pdf") {
      return <IconFileTypePdf className="relative h-16 w-16 text-red-600" />
    }

    return <IconFile className="relative h-16 w-16 text-primary" />
  }, [])

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Import Data</h1>
          <p className="text-muted-foreground mt-2">
            Upload CSV/Excel files to import leads into the system
          </p>
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
          <div className="flex items-start gap-3 mb-3">
            <IconInfoCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <p className="text-sm font-medium">Download sample templates:</p>
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1 bg-primary/10 hover:bg-primary/20 border-primary/30"
              onClick={() => handleDownloadTemplate("csv")}
            >
              <IconFile className="h-4 w-4 mr-2" />
              CSV Template
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 bg-primary/10 hover:bg-primary/20 border-primary/30"
              onClick={() => handleDownloadTemplate("excel")}
            >
              <IconFile className="h-4 w-4 mr-2" />
              Excel Template
            </Button>
            <Button
              type="button"
              variant="outline"
              className="bg-primary/10 hover:bg-primary/20 border-primary/30"
              onClick={handleViewCSVFiles}
            >
              <IconDatabase className="h-4 w-4 mr-2" />
              View All CSV Data
            </Button>
          </div>
        </div>

      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Upload File */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Warning */}
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <IconAlertTriangle className="h-5 w-5 text-destructive mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-destructive text-sm mb-1">
                    IMPORTANT:
                  </p>
                  <p className="text-sm text-foreground">
                    Please upload leads from ONE COUNTRY ONLY per file. Do not
                    mix multiple countries in a single upload. This is critical
                    for data integrity.
                  </p>
                </div>
              </div>
            </div>


            {/* File Upload Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50",
                selectedFile && "border-primary/50 bg-primary/5"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-lg blur-xl" />
                  {selectedFile ? (
                    renderFileIcon(selectedFile.name)
                  ) : (
                    <IconUpload className="relative h-16 w-16 text-primary" />
                  )}
                </div>
                <div className="text-center space-y-2">

                  {!selectedFile && (
                    <p className="text-base font-medium">
                      Choose your file
                    </p>
                  )}

                  {selectedFile && (
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p className="font-medium text-foreground">
                        {selectedFile.name}
                      </p>
                      <p>
                        {(selectedFile.size / 1024).toFixed(1)} KB •{" "}
                        {selectedFile.type || "CSV/Excel"}
                      </p>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={selectedFile ? resetSelectedFile : handleBrowseClick}
                    className={`mt-2 ${selectedFile ? "bg-destructive/10 hover:bg-destructive/20 border-destructive/30 text-destructive" : ""}`}
                  >
                    {selectedFile ? (
                      <>
                        <IconX className="h-4 w-4 mr-2" />
                        Remove File
                      </>
                    ) : (
                      <>
                        <IconUpload className="h-4 w-4 mr-2" />
                        Browse Files
                      </>
                    )}
                  </Button>
                </div>
                {!selectedFile && (
                  <p className="text-xs text-muted-foreground">
                    Supported: CSV, Excel (.xlsx, .xls)
                  </p>
                )}
              </div>
            </div>

            {/* Configuration */}
            <div className="space-y-4 pt-4 border-t">
              <div className="space-y-2">
                <Label htmlFor="country">Select Country *</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="country">
                    <SelectValue placeholder="Choose the country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Australia">Australia</SelectItem>
                    <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                onClick={handleUpload}
                className="w-full"
                disabled={!selectedFile || !country || isUploading}
              >
                {isUploading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Uploading…
                  </span>
                ) : (
                  <>
                    <IconUpload className="h-4 w-4 mr-2" />
                    Upload and Review
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Import Instructions */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>Import Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Instructions */}
            <div className="space-y-4">
              {UPLOAD_STEPS.map((step, index) => (
                <div className="flex gap-3" key={`${step.title}-${index}`}>
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold shrink-0">
                    {index + 1}
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-foreground">{step.title}</p>
                    {step.description && (
                      <p className="text-muted-foreground">{step.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Required Fields */}
            <div className="pt-4 border-t">
              <h3 className="font-semibold mb-4">Required Fields:</h3>
              <div className="grid grid-cols-2 gap-3">
                {REQUIRED_FIELDS.map((field) => (
                  <div className="flex items-center gap-2" key={field}>
                    <IconCircleCheck className="h-4 w-4 text-green-600 shrink-0" />
                    <span className="text-sm">{field}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isResultDialogOpen} onOpenChange={setIsResultDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Summary</DialogTitle>
            <DialogDescription>
              Review the outcome of the recent leads import.
            </DialogDescription>
          </DialogHeader>

          {result ? (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="font-medium text-foreground">{result.message}</p>
                {result.source_reference && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Reference: {result.source_reference}
                  </p>
                )}
                {result.file_url && (
                  <a
                    href={result.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center text-sm font-medium text-primary hover:text-primary/80"
                  >
                    Download processed file
                  </a>
                )}
              </div>

              {result.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <SummaryTile label="Total Rows" value={result.summary.total_rows} />
                  <SummaryTile label="Accepted" value={result.summary.accepted} />
                  <SummaryTile label="Rejected" value={result.summary.rejected} />
                  <SummaryTile label="Duplicates" value={result.summary.duplicates} />
                </div>
              )}

              {result.errors && result.errors.length > 0 && (
                <section className="space-y-3">
                  <header className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-destructive flex items-center gap-2">
                      <IconAlertTriangle className="h-4 w-4" />
                      Errors ({result.errors.length})
                    </h4>
                  </header>
                  <ScrollArea className="h-40 rounded-md border p-3">
                    <ul className="space-y-2 text-sm">
                      {result.errors.map((item, index) => (
                        <li
                          key={`error-${item.row}-${index}`}
                          className="flex items-start gap-3 rounded-md bg-destructive/10 p-2 text-destructive"
                        >
                          <span className="mt-0.5 text-xs font-semibold">
                            Row {item.row}
                          </span>
                          <span>{item.error}</span>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </section>
              )}

              {result.duplicates && result.duplicates.length > 0 && (
                <section className="space-y-3">
                  <header className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-amber-600 flex items-center gap-2">
                      <IconInfoCircle className="h-4 w-4" />
                      Duplicates ({result.duplicates.length})
                    </h4>
                  </header>
                  <ScrollArea className="h-36 rounded-md border p-3">
                    <ul className="space-y-2 text-sm text-amber-700">
                      {result.duplicates.map((item, index) => (
                        <li
                          key={`duplicate-${item.row}-${index}`}
                          className="flex items-start gap-3 rounded-md bg-amber-50 p-2"
                        >
                          <span className="mt-0.5 text-xs font-semibold">
                            Row {item.row}
                          </span>
                          <span>{item.reason ?? "Duplicate entry detected."}</span>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </section>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No upload summary is available yet.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-4xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-xl font-semibold">All Leads CSV Files</SheetTitle>
            <SheetDescription className="text-md text-muted-foreground">
              View all uploaded CSV files with their statistics and details.
            </SheetDescription>
          </SheetHeader>

          <div className="p-4">
            {isLoadingFiles ? (
              <div className="flex items-center justify-center py-12">
                <span className="h-6 w-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                <span className="ml-3 text-sm text-muted-foreground">
                  Loading CSV files...
                </span>
              </div>
            ) : csvFiles.length === 0 ? (
              <div className="text-center py-12">
                <IconFileSpreadsheet className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No CSV files found.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Country</TableHead>
                      <TableHead>Accepted</TableHead>
                      <TableHead>Rejected</TableHead>
                      <TableHead>Duplicates</TableHead>
                      <TableHead>Total Rows</TableHead>
                      <TableHead>Uploaded At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {csvFiles.map((file) => (
                      <TableRow key={file.id}>

                        <TableCell>
                          <Badge variant="outline">{file.country || "N/A"}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-green-500/10 text-green-700 hover:bg-green-500/20">
                            {file.accepted}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-red-500/10 text-red-700 hover:bg-red-500/20">
                            {file.errors}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-amber-500/10 text-amber-700 hover:bg-amber-500/20">
                            {file.duplicates}
                          </Badge>
                        </TableCell>
                        <TableCell>{file.total_rows}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(file.uploaded_at)}
                        </TableCell>
                        <TableCell>
                          <a
                            href={file.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary/80 text-sm font-medium"
                          >
                            Download
                          </a>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-background p-3 text-center shadow-sm">
      <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
        {label}
      </p>
      <p className="text-lg font-semibold text-foreground">{value}</p>
    </div>
  )
}

const UPLOAD_STEPS = [
  {
    title: "Download either CSV or Excel template file",
  },
  {
    title: "Add your lead information",
    description: "Remember: ONE COUNTRY per file only.",
  },
  {
    title: "Save your data",
    description: "Ensure the file is saved as CSV or Excel (.xlsx, .xls).",
  },
  {
    title: "Select the country in the upload form",
  },
  {
    title: "Upload your file and review the results",
    description: "Fix any errors from the summary if needed.",
  },
] satisfies { title: string; description?: string }[]

const REQUIRED_FIELDS = [
  "Student Name",
  "Parent Name",
  "Email",
  "Phone",
  "Grade",
  "City",
  "School",
  "Stage",
  "Source",
] as const