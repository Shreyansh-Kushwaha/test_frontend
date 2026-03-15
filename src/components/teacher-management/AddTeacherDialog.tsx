"use client"
import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconUpload, IconX, IconFileTypePdf, IconLoader2, IconCalendar } from "@tabler/icons-react"
import { format } from "date-fns"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Spinner } from "@/components/ui/spinner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { createTeacher, updateTeacher, fetchTeacherById, uploadFile, type CreateTeacherPayload } from "@/services/teacherService"
import { Skeleton } from "@/components/ui/skeleton"

const addTeacherFormSchema = z.object({
  teacher_id: z.string().min(1, "Teacher ID is required"),
  teacher_name: z.string().min(1, "Teacher name is required"),
  teacher_email: z.string().email("Invalid email address").min(1, "Email is required"),
  teacher_contact_number: z.string().min(1, "Contact number is required"),

  // New fields specifically for the Member API (optional so it doesn't break Edit mode)
  user_name: z.string().optional(),
  password: z.string().optional(),

  // Backend required fields uncommented below:
  date_of_birth: z.date().optional().or(z.string().optional()),
  subjects: z.array(z.string()).min(1, "At least one subject is required"),
  grades: z.array(z.string()).min(1, "At least one grade is required"),

  // country_code: z.string().min(1, "Country code is required"),
  // status: z.enum(["Active", "Paused", "Dropped", "Resigned/ Left"]),
  // gender: z.enum(["M", "F", "O"]),
  // joined_on: z.date().optional().or(z.string().optional()),
  // aadhar_card_number: z.string().optional(),
  // pan_card_number: z.string().optional(),
  // bank_account_holder_name: z.string().optional(),
  // bank_account_number: z.string().optional(),
  // bank_ifsc_code: z.string().optional(),
  // bank_name: z.string().optional(),
  // upi_id: z.string().optional(),
  // linkedin_profile_link: z.string().url("Invalid URL").optional().or(z.literal("")),
  // profile_pic_url: z.string().optional(),
  // agreement: z.string().optional(),
  // agreement_file_url: z.string().optional(),
  // aadhar_file_url: z.string().optional(),
  // cancelled_cheque_url: z.string().optional(),
  // pan_card_url: z.string().optional(),
})

type AddTeacherFormValues = z.infer<typeof addTeacherFormSchema>

type AddTeacherDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  teacherId?: string | null // Keep this as prop to distinguish Edit/Create
  // Optional: allow callers (like public teacher form) to pass auth explicitly
  authToken?: string
  authTokenType?: string
  // Optional: legacy/compat prop (not used currently)
  apiBase?: string
};

const SUBJECTS = [
  "Maths",
  "Science",
  "English",
  "Physics",
  "Chemistry",
  "Biology",
  "History",
  "Geography",
  "Computer Science",
  "Economics",
  "Business Studies",
  "Psychology",
];

const GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]

const COUNTRY_CODES = [
  { value: "+91", label: "+91 (India)" },
  { value: "+92", label: "+92 (Pakistan)" },
  { value: "+1", label: "+1 (USA/Canada)" },
  { value: "+44", label: "+44 (UK)" },
  { value: "+61", label: "+61 (Australia)" },
  { value: "+971", label: "+971 (UAE)" },
]

export function AddTeacherDialog({
  open,
  onOpenChange,
  onSuccess,
  teacherId,
  authToken,
  authTokenType,
}: AddTeacherDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [uploadingFile, setUploadingFile] = React.useState<string | null>(null)
  const [selectedSubject, setSelectedSubject] = React.useState<string>("")
  const [selectedGrade, setSelectedGrade] = React.useState<string>("")

  const [profilePicPreview, setProfilePicPreview] = React.useState<string | null>(null)
  const [agreementPreview, setAgreementPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [aadharPreview, setAadharPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [panPreview, setPanPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [chequePreview, setChequePreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)

  // Separate state to track uploaded file URLs (ensures we always have the latest)
  const [uploadedUrls, setUploadedUrls] = React.useState<{
    profile_pic_url: string
    agreement_file_url: string
    aadhar_file_url: string
    pan_card_url: string
    cancelled_cheque_url: string
  }>({
    profile_pic_url: "",
    agreement_file_url: "",
    aadhar_file_url: "",
    pan_card_url: "",
    cancelled_cheque_url: "",
  })

  const profilePicFileRef = React.useRef<HTMLInputElement>(null)
  const agreementFileRef = React.useRef<HTMLInputElement>(null)
  const aadharFileRef = React.useRef<HTMLInputElement>(null)
  const panFileRef = React.useRef<HTMLInputElement>(null)
  const chequeFileRef = React.useRef<HTMLInputElement>(null)

  const token = authToken ?? Cookies.get("auth_token") ?? ""
  const tokenType = authTokenType ?? Cookies.get("auth_token_type") ?? "Bearer"

  const form = useForm<AddTeacherFormValues>({
    resolver: zodResolver(addTeacherFormSchema),
    defaultValues: {
      teacher_id: "",
      teacher_name: "",
      teacher_email: "",
      teacher_contact_number: "",
      user_name: "",
      password: "",
      date_of_birth: undefined,
      subjects: [],
      grades: [],
      // country_code: "",
      // status: "Active",
      // gender: "M",
      // joined_on: undefined,
      // aadhar_card_number: "",
      // pan_card_number: "",
      // bank_account_holder_name: "",
      // bank_account_number: "",
      // bank_ifsc_code: "",
      // bank_name: "",
      // upi_id: "",
      // linkedin_profile_link: "",
      // profile_pic_url: "",
      // agreement: "",
      // agreement_file_url: "",
      // aadhar_file_url: "",
      // cancelled_cheque_url: "",
      // pan_card_url: "",
    },
  })

  const handleFileUpload = async (file: File, fieldName: "profile_pic_url" | "agreement_file_url" | "aadhar_file_url" | "pan_card_url" | "cancelled_cheque_url") => {
    if (!file) return

    // Create preview URL and check if PDF immediately
    const previewUrl = URL.createObjectURL(file)
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    const preview = { url: previewUrl, isPdf }

    // Set preview immediately
    if (fieldName === "profile_pic_url") {
      setProfilePicPreview(previewUrl)
    } else if (fieldName === "agreement_file_url") {
      setAgreementPreview(preview)
    } else if (fieldName === "aadhar_file_url") {
      setAadharPreview(preview)
    } else if (fieldName === "pan_card_url") {
      setPanPreview(preview)
    } else if (fieldName === "cancelled_cheque_url") {
      setChequePreview(preview)
    }

    try {
      setUploadingFile(fieldName)
      const result = await uploadFile(file, token, tokenType)

      // Use shouldDirty and shouldTouch to ensure form tracks the change
      // form.setValue(fieldName, result.file_url, { 
      //   shouldDirty: true, 
      //   shouldTouch: true,
      //   shouldValidate: true 
      // })

      // Also update our separate state to ensure we always have the latest URL
      setUploadedUrls(prev => {
        const newUrls = {
          ...prev,
          [fieldName]: result.file_url
        }
        console.log(`[AddTeacherDialog] Updated uploadedUrls:`, newUrls)
        return newUrls
      })

      console.log(`[AddTeacherDialog] File uploaded for ${fieldName}:`, result.file_url)

      toast.success("File uploaded successfully")
    } catch (err) {
      // Remove preview on error
      if (fieldName === "profile_pic_url") {
        URL.revokeObjectURL(previewUrl)
        setProfilePicPreview(null)
      } else if (fieldName === "agreement_file_url") {
        URL.revokeObjectURL(previewUrl)
        setAgreementPreview(null)
      } else if (fieldName === "aadhar_file_url") {
        URL.revokeObjectURL(previewUrl)
        setAadharPreview(null)
      } else if (fieldName === "pan_card_url") {
        URL.revokeObjectURL(previewUrl)
        setPanPreview(null)
      } else if (fieldName === "cancelled_cheque_url") {
        URL.revokeObjectURL(previewUrl)
        setChequePreview(null)
      }

      const message = err instanceof Error ? err.message : "Failed to upload file."
      toast.error(message)
    } finally {
      setUploadingFile(null)
    }
  }

  const handleRemoveFile = (fieldName: "profile_pic_url" | "agreement_file_url" | "aadhar_file_url" | "pan_card_url" | "cancelled_cheque_url") => {
    if (fieldName === "profile_pic_url" && profilePicPreview) {
      // Only revoke if it's a blob URL (starts with blob:)
      if (profilePicPreview.startsWith("blob:")) {
        URL.revokeObjectURL(profilePicPreview)
      }
      setProfilePicPreview(null)
      // form.setValue("profile_pic_url", "")
      if (profilePicFileRef.current) profilePicFileRef.current.value = ""
    } else if (fieldName === "agreement_file_url" && agreementPreview) {
      // Only revoke if it's a blob URL (starts with blob:)
      if (agreementPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(agreementPreview.url)
      }
      setAgreementPreview(null)
      // form.setValue("agreement_file_url", "")
      if (agreementFileRef.current) agreementFileRef.current.value = ""
    } else if (fieldName === "aadhar_file_url" && aadharPreview) {
      // Only revoke if it's a blob URL (starts with blob:)
      if (aadharPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(aadharPreview.url)
      }
      setAadharPreview(null)
      // form.setValue("aadhar_file_url", "")
      if (aadharFileRef.current) aadharFileRef.current.value = ""
    } else if (fieldName === "pan_card_url" && panPreview) {
      // Only revoke if it's a blob URL (starts with blob:)
      if (panPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(panPreview.url)
      }
      setPanPreview(null)
      // form.setValue("pan_card_url", "")
      if (panFileRef.current) panFileRef.current.value = ""
    } else if (fieldName === "cancelled_cheque_url" && chequePreview) {
      // Only revoke if it's a blob URL (starts with blob:)
      if (chequePreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(chequePreview.url)
      }
      setChequePreview(null)
      // form.setValue("cancelled_cheque_url", "")
      if (chequeFileRef.current) chequeFileRef.current.value = ""
    }
  }

  // Uncommented watchedGrades since subjects/grades are required
  const watchedGrades = form.watch("grades")

  const handleAddSubjectGradePair = () => {
    const subject = selectedSubject
    const grade = selectedGrade

    if (!subject || !grade) {
      toast.error("Please select both subject and grade.")
      return
    }

    const subjects = form.getValues("subjects") ?? []
    const grades = form.getValues("grades") ?? []

    // Prevent duplicates of the exact same pair
    const alreadyExists = subjects.some((s, idx) => s === subject && grades[idx] === grade)
    if (alreadyExists) {
      toast.error("This subject & grade is already added.")
      return
    }

    form.setValue("subjects", [...subjects, subject], { shouldDirty: true, shouldTouch: true, shouldValidate: true })
    form.setValue("grades", [...grades, grade], { shouldDirty: true, shouldTouch: true, shouldValidate: true })

    setSelectedSubject("")
    setSelectedGrade("")
  }

  const handleRemoveSubjectGradePair = (index: number) => {
    const subjects = form.getValues("subjects") ?? []
    const grades = form.getValues("grades") ?? []

    form.setValue(
      "subjects",
      subjects.filter((_, i) => i !== index),
      { shouldDirty: true, shouldTouch: true, shouldValidate: true }
    )
    form.setValue(
      "grades",
      grades.filter((_, i) => i !== index),
      { shouldDirty: true, shouldTouch: true, shouldValidate: true }
    )
  }

  // Reset all state when dialog closes
  React.useEffect(() => {
    if (!open) {
      // Clean up blob URLs
      if (profilePicPreview && profilePicPreview.startsWith("blob:")) {
        URL.revokeObjectURL(profilePicPreview)
      }
      if (agreementPreview && agreementPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(agreementPreview.url)
      }
      if (aadharPreview && aadharPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(aadharPreview.url)
      }
      if (panPreview && panPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(panPreview.url)
      }
      if (chequePreview && chequePreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(chequePreview.url)
      }

      // Reset all previews, uploadedUrls, and form
      setProfilePicPreview(null)
      setAgreementPreview(null)
      setAadharPreview(null)
      setPanPreview(null)
      setChequePreview(null)
      setUploadedUrls({
        profile_pic_url: "",
        agreement_file_url: "",
        aadhar_file_url: "",
        pan_card_url: "",
        cancelled_cheque_url: "",
      })
      setIsLoading(false)
      setSelectedSubject("")
      setSelectedGrade("")
      form.reset()
    }
  }, [open])

  // Fetch teacher data when in edit mode - always make fresh API call
  React.useEffect(() => {
    if (open && teacherId) {
      const loadTeacherData = async () => {
        try {
          setIsLoading(true)
          // Reset previews and uploadedUrls before loading new data
          setProfilePicPreview(null)
          setAgreementPreview(null)
          setAadharPreview(null)
          setPanPreview(null)
          setChequePreview(null)
          setUploadedUrls({
            profile_pic_url: "",
            agreement_file_url: "",
            aadhar_file_url: "",
            pan_card_url: "",
            cancelled_cheque_url: "",
          })

          const response = await fetchTeacherById(teacherId, token, tokenType)
          const teacher = response.data

          // Uncommented these since subjects and grades are needed
          const loadedSubjects = teacher.subjects || []
          const loadedGrades = teacher.grades || []
          const pairLen = Math.min(loadedSubjects.length, loadedGrades.length)

          // Set form values
          form.reset({
            teacher_id: teacher.teacher_id || "", // Ensure you match the property name returned from API
            teacher_name: teacher.teacher_name || "",
            teacher_email: teacher.teacher_email || "",
            teacher_contact_number: teacher.teacher_contact_number || "",
            date_of_birth: teacher.date_of_birth ? new Date(teacher.date_of_birth) : undefined,
            subjects: loadedSubjects.slice(0, pairLen),
            grades: loadedGrades.slice(0, pairLen),
            // We do not fetch/populate password and user_name here since edit mode won't use them
            // country_code: teacher.country_code || "",
            // status: teacher.status || "Active",
            // gender: (teacher.gender === "M" || teacher.gender === "F" 
            //   ? teacher.gender 
            //   : (teacher.gender === "O" ? "O" : "M")) || "M",
            // joined_on: teacher.joined_on ? (() => {
            //   // Parse "November 2025" format
            //   const parts = teacher.joined_on.split(" ")
            //   if (parts.length === 2) {
            //     const month = new Date(`${parts[0]} 1, ${parts[1]}`).getMonth()
            //     const year = parseInt(parts[1])
            //     return new Date(year, month, 1)
            //   }
            //   return undefined
            // })() : undefined,
            // aadhar_card_number: teacher.aadhar_card_number || "",
            // pan_card_number: teacher.pan_card_number || "",
            // bank_account_holder_name: teacher.bank_account_holder_name || "",
            // bank_account_number: teacher.bank_account_number || "",
            // bank_ifsc_code: teacher.bank_ifsc_code || "",
            // bank_name: teacher.bank_name || "",
            // upi_id: teacher.upi_id || "",
            // linkedin_profile_link: teacher.linkedin_profile_link || "",
            // profile_pic_url: teacher.profile_pic_url || "",
            // agreement: teacher.agreement || "",
            // agreement_file_url: teacher.agreement_file_url || "",
            // aadhar_file_url: teacher.aadhar_file_url || "",
            // cancelled_cheque_url: teacher.cancelled_cheque_url || "",
            // pan_card_url: teacher.pan_card_url || "",
          })

          // Set uploadedUrls with loaded file URLs
          const loadedUrls = {
            profile_pic_url: teacher.profile_pic_url || "",
            agreement_file_url: teacher.agreement_file_url || "",
            aadhar_file_url: teacher.aadhar_file_url || "",
            pan_card_url: teacher.pan_card_url || "",
            cancelled_cheque_url: teacher.cancelled_cheque_url || "",
          }
          console.log("[AddTeacherDialog] Setting uploadedUrls from loaded teacher:", loadedUrls)
          setUploadedUrls(loadedUrls)

          // Set previews for existing files
          if (teacher.profile_pic_url) {
            setProfilePicPreview(teacher.profile_pic_url)
          }
          if (teacher.agreement_file_url) {
            const isPdf = teacher.agreement_file_url.toLowerCase().endsWith(".pdf")
            setAgreementPreview({ url: teacher.agreement_file_url, isPdf })
          }
          if (teacher.aadhar_file_url) {
            const isPdf = teacher.aadhar_file_url.toLowerCase().endsWith(".pdf")
            setAadharPreview({ url: teacher.aadhar_file_url, isPdf })
          }
          if (teacher.pan_card_url) {
            const isPdf = teacher.pan_card_url.toLowerCase().endsWith(".pdf")
            setPanPreview({ url: teacher.pan_card_url, isPdf })
          }
          if (teacher.cancelled_cheque_url) {
            const isPdf = teacher.cancelled_cheque_url.toLowerCase().endsWith(".pdf")
            setChequePreview({ url: teacher.cancelled_cheque_url, isPdf })
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : "Failed to load teacher data."
          toast.error(message)
        } finally {
          setIsLoading(false)
        }
      }
      loadTeacherData()
    } else if (open && !teacherId) {
      // Reset form for new teacher
      form.reset()
      setProfilePicPreview(null)
      setAgreementPreview(null)
      setAadharPreview(null)
      setPanPreview(null)
      setChequePreview(null)
      setUploadedUrls({
        profile_pic_url: "",
        agreement_file_url: "",
        aadhar_file_url: "",
        pan_card_url: "",
        cancelled_cheque_url: "",
      })
      setIsLoading(false)
      setSelectedSubject("")
      setSelectedGrade("")
    }
  }, [open, teacherId, token, tokenType, form])

  const onSubmit = async (data: AddTeacherFormValues) => {
    // Manual validation for the new fields since they are optional in Zod to prevent Edit mode issues
    if (!teacherId) {
      if (!data.user_name || !data.password) {
        toast.error("Username and Password are required to create a member account.")
        return
      }
    }

    try {
      setIsSubmitting(true)

      console.log("[AddTeacherDialog] uploadedUrls state:", uploadedUrls)

      // Use uploadedUrls state for file URLs - this ensures we get the latest uploaded values
      // Build base payload
      const payload: any = { // Changed to any to bypass TS complaining about missing required fields mapped from the schema
        teacher_id: data.teacher_id,
        teacher_name: data.teacher_name,
        teacher_email: data.teacher_email,
        teacher_contact_number: data.teacher_contact_number,

        // Unleashing the required fields for backend validation:
        date_of_birth:
          data.date_of_birth && typeof data.date_of_birth === "object"
            ? format(data.date_of_birth, "yyyy-MM-dd")
            : data.date_of_birth || undefined,
        subjects: data.subjects,
        grades: data.grades,

        // country_code: data.country_code,
        // status: data.status,
        // gender: data.gender as "M" | "F" | "O",
        // joined_on:
        //   data.joined_on && typeof data.joined_on === "object"
        //     ? format(data.joined_on, "MMMM yyyy")
        //     : data.joined_on || undefined,
        // aadhar_card_number: data.aadhar_card_number || undefined,
        // pan_card_number: data.pan_card_number || undefined,
        // bank_account_holder_name: data.bank_account_holder_name || undefined,
        // bank_account_number: data.bank_account_number || undefined,
        // bank_ifsc_code: data.bank_ifsc_code || undefined,
        // bank_name: data.bank_name || undefined,
        // upi_id: data.upi_id || undefined,
        // linkedin_profile_link: data.linkedin_profile_link || undefined,
        // agreement: data.agreement || undefined,
      }

      // Always include file URL fields if they have a value (don't use || undefined which strips empty strings)
      // This ensures the backend receives these fields for update
      // if (uploadedUrls.profile_pic_url) {
      //   payload.profile_pic_url = uploadedUrls.profile_pic_url
      // }
      // if (uploadedUrls.agreement_file_url) {
      //   payload.agreement_file_url = uploadedUrls.agreement_file_url
      // }
      // if (uploadedUrls.aadhar_file_url) {
      //   payload.aadhar_file_url = uploadedUrls.aadhar_file_url
      // }
      // if (uploadedUrls.pan_card_url) {
      //   payload.pan_card_url = uploadedUrls.pan_card_url
      // }
      // if (uploadedUrls.cancelled_cheque_url) {
      //   payload.cancelled_cheque_url = uploadedUrls.cancelled_cheque_url
      // }

      console.log("[AddTeacherDialog] Final payload:", JSON.stringify(payload, null, 2))

      if (teacherId) {
        // Just update existing teacher
        await updateTeacher(teacherId, payload, token, tokenType)
        toast.success("Teacher updated successfully!")
      } else {
        // 1. Create Teacher
        await createTeacher(payload, token, tokenType)

        // 2. Automatically Create User/Member
        try {
          const userPayload = {
            full_name: data.teacher_name,
            user_name: data.user_name,
            email: data.teacher_email,
            password: data.password,
            phone_number: data.teacher_contact_number,
            designation: "Teacher",
            is_admin: false,
            is_manager: false,
            is_teacher: true
          }

          const memberRes = await fetch("/api/users", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `${tokenType} ${token}`
            },
            body: JSON.stringify(userPayload)
          })

          if (!memberRes.ok) {
            throw new Error(await memberRes.text())
          }

          toast.success("Teacher and Member created successfully!")
        } catch (memberErr) {
          console.error("Failed creating member for new teacher:", memberErr)
          toast.error("Teacher created, but Member account setup failed.")
        }
      }

      // Clean up blob URLs (only if they're blob URLs)
      if (profilePicPreview && profilePicPreview.startsWith("blob:")) {
        URL.revokeObjectURL(profilePicPreview)
      }
      if (agreementPreview && agreementPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(agreementPreview.url)
      }
      if (aadharPreview && aadharPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(aadharPreview.url)
      }
      if (panPreview && panPreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(panPreview.url)
      }
      if (chequePreview && chequePreview.url.startsWith("blob:")) {
        URL.revokeObjectURL(chequePreview.url)
      }

      form.reset()
      setProfilePicPreview(null)
      setAgreementPreview(null)
      setAadharPreview(null)
      setPanPreview(null)
      setChequePreview(null)
      onSuccess?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create teacher."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{teacherId ? "Edit Teacher" : "Add Teacher"}</DialogTitle>
          <DialogDescription>
            {teacherId 
              ? "Update the teacher details below."
              : "Fill in the details to add a new teacher to the system."}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(90vh-120px)] pr-4">
          {isLoading ? (
            <div className="space-y-6">
              {/* Basic Details Skeleton */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    {/*
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    */}
                  </div>
                </CardContent>
              </Card>

              {/* Data Skeleton - Uncommented */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Data (Subject & Course)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Additional Info Skeleton */}
              {/*
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Additional Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              */}
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Basic Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">

                  {/* Teacher ID Field */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="teacher_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Teacher ID</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter teacher ID" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="teacher_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Teacher Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter teacher name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="teacher_email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="Enter email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/*
                    <FormField
                      control={form.control}
                      name="country_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country Code</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select country code" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COUNTRY_CODES.map((code) => (
                                <SelectItem key={code.value} value={code.value}>
                                  {code.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    */}
                    <FormField
                      control={form.control}
                      name="teacher_contact_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contact Number</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="Enter contact number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Show member setup fields only if we're creating a new teacher */}
                  {!teacherId && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="user_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter username for member login" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Enter member password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Date of Birth grid section - uncommented just the DOB field part */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="date_of_birth"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Date of Birth</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild className="hover:none">
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    "w-full pl-3 hover:scale-100 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    typeof field.value === "string" ? (
                                      field.value
                                    ) : (
                                      format(field.value, "PPP")
                                    )
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value instanceof Date ? field.value : field.value ? new Date(field.value) : undefined}
                                onSelect={(date) => {
                                  field.onChange(date)
                                }}
                                captionLayout="dropdown"
                                fromYear={1950}
                                toYear={new Date().getFullYear()}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/*
                    <FormField
                      control={form.control}
                      name="joined_on"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Joined On</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={cn(
                                    "w-full pl-3 text-left hover:scale-100 font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    typeof field.value === "string" ? (
                                      field.value
                                    ) : (
                                      format(field.value, "PPP")
                                    )
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value instanceof Date ? field.value : field.value ? new Date(field.value) : undefined}
                                onSelect={(date) => {
                                  field.onChange(date)
                                }}
                                captionLayout="dropdown"
                                fromYear={2020}
                                toYear={new Date().getFullYear() + 5}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    */}
                  </div>

                  {/*
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="hover:scale-100 w-full">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Active">Active</SelectItem>
                              <SelectItem value="Paused">Paused</SelectItem>
                              <SelectItem value="Dropped">Dropped</SelectItem>
                              <SelectItem value="Resigned/ Left">Resigned/ Left</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="hover:scale-100 w-full">
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="M">Male</SelectItem>
                              <SelectItem value="F">Female</SelectItem>
                              <SelectItem value="O">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  */}

                </CardContent>
                </Card>

              {/* Data (Subject & Course) - Uncommented for subjects/grades validation */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Data (Subject & Course)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <FormLabel>Subject & Grade</FormLabel>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Subject</Label>
                        <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                          <SelectContent>
                            {SUBJECTS.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Grade</Label>
                        <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select grade" />
                          </SelectTrigger>
                          <SelectContent>
                            {GRADES.map((g) => (
                              <SelectItem key={g} value={g}>
                                {g}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-end">
                        <Button type="button" variant="black" className="w-full" onClick={handleAddSubjectGradePair}>
                          Add
                        </Button>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="subjects"
                      render={({ field }) => {
                        const subjects = field.value ?? []
                        const grades = watchedGrades ?? []
                        const pairs = subjects.map((s, idx) => ({ subject: s, grade: grades[idx] }))

                        return (
                          <FormItem className="mt-4">
                            <div className="border rounded-md p-3 space-y-2">
                              {pairs.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No subject added yet.</p>
                              ) : (
                                <div className="space-y-2">
                                  {pairs.map((p, idx) => (
                                    <div
                                      key={`${p.subject}-${p.grade}-${idx}`}
                                      className="flex items-center justify-between rounded-md border px-3 py-2"
                                    >
                                      <div className="flex items-center gap-2 text-sm">
                                        <span className="font-medium">{p.subject}</span>
                                        <span className="text-muted-foreground">•</span>
                                        <span className="text-muted-foreground">Grade {p.grade ?? "-"}</span>
                                      </div>
                                      <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => handleRemoveSubjectGradePair(idx)}
                                      >
                                        <IconX className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />

                    <FormField
                      control={form.control}
                      name="grades"
                      render={() => <FormItem className="hidden"><FormMessage /></FormItem>}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Additional Info */}
              {/*
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Linkedin Profile</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="linkedin_profile_link"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Linkedin Profile Link</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter Linkedin profile link" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />  
                </CardContent>
              </Card>
              */}

              {/* Important Documents */}
              {/*
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Important Documents</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="aadhar_card_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Aadhar Card Number</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Enter Aadhar number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pan_card_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>PAN Card Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter PAN number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              */}

              {/* Bank Details */}
              {/*
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Bank Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="bank_account_holder_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Holder Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter account holder name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="bank_account_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Account Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter account number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bank_ifsc_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>IFSC Code</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter IFSC code" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="bank_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bank Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter bank name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="upi_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>UPI ID</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter UPI ID" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              */}

              {/* Documents Upload */}
              {/*
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Upload Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-10">
              */}

                    {/* Profile Picture Upload */}
              {/*
                    <div className="space-y-2">
                      <FormLabel>Profile Picture</FormLabel>
                      <div className="space-y-2">
                        {!profilePicPreview && (
                          <Input
                            ref={profilePicFileRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                handleFileUpload(file, "profile_pic_url")
                              }
                            }}
                            disabled={uploadingFile === "profile_pic_url"}
                          />
                        )}
                        {profilePicPreview && (
                          <div className="relative w-40 h-40 border  flex items-center justify-center">
                            <Image
                              width={200}
                              height={200}
                              src={profilePicPreview}
                              alt="Profile preview"
                              className={`w-full h-full object-cover ${uploadingFile === "profile_pic_url" ? "opacity-50" : ""}`}
                            />
                            {uploadingFile === "profile_pic_url" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 ">
                                <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6  bg-red-500 text-white hover:bg-red-600 z-40"
                              onClick={() => handleRemoveFile("profile_pic_url")}
                              disabled={uploadingFile === "profile_pic_url"}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
              */}

                    {/* Agreement Upload */}
              {/*
                    <div className="space-y-2">
                      <FormLabel>Agreement</FormLabel>
                      <div className="space-y-2">
                        {!agreementPreview && (
                          <Input
                            ref={agreementFileRef}
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                handleFileUpload(file, "agreement_file_url")
                              }
                            }}
                            disabled={uploadingFile === "agreement_file_url"}
                          />
                        )}
                        {agreementPreview && (
                          <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted">
                            {agreementPreview.isPdf ? (
                              <IconFileTypePdf className={`w-40 h-40 text-red-600 ${uploadingFile === "agreement_file_url" ? "opacity-50" : ""}`} />
                            ) : (
                              <img
                                src={agreementPreview.url}
                                alt="Agreement preview"
                                className={`w-full h-full object-cover rounded ${uploadingFile === "agreement_file_url" ? "opacity-50" : ""}`}
                              />
                            )}
                            {uploadingFile === "agreement_file_url" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded">
                                <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 z-10"
                              onClick={() => handleRemoveFile("agreement_file_url")}
                              disabled={uploadingFile === "agreement_file_url"}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
              */}

                    {/* Aadhar Card Upload */}
              {/*
                    <div className="space-y-2">
                      <FormLabel>Aadhar Card</FormLabel>
                      <div className="space-y-2">
                        {!aadharPreview && (
                          <Input
                            ref={aadharFileRef}
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                handleFileUpload(file, "aadhar_file_url")
                              }
                            }}
                            disabled={uploadingFile === "aadhar_file_url"}
                          />
                        )}
                        {aadharPreview && (
                          <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted">
                            {aadharPreview.isPdf ? (
                              <IconFileTypePdf className={`w-40 h-40 text-red-600 ${uploadingFile === "aadhar_file_url" ? "opacity-50" : ""}`} />
                            ) : (
                              <img
                                src={aadharPreview.url}
                                alt="Aadhar preview"
                                className={`w-full h-full object-cover rounded ${uploadingFile === "aadhar_file_url" ? "opacity-50" : ""}`}
                              />
                            )}
                            {uploadingFile === "aadhar_file_url" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded">
                                <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 z-10"
                              onClick={() => handleRemoveFile("aadhar_file_url")}
                              disabled={uploadingFile === "aadhar_file_url"}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
              */}

                    {/* PAN Card Upload */}
              {/*
                    <div className="space-y-2">
                      <FormLabel>PAN Card</FormLabel>
                      <div className="space-y-2">
                        {!panPreview && (
                          <Input
                            ref={panFileRef}
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                handleFileUpload(file, "pan_card_url")
                              }
                            }}
                            disabled={uploadingFile === "pan_card_url"}
                          />
                        )}
                        {panPreview && (
                          <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted">
                            {panPreview.isPdf ? (
                              <IconFileTypePdf className={`w-40 h-40 text-red-600 ${uploadingFile === "pan_card_url" ? "opacity-50" : ""}`} />
                            ) : (
                              <img
                                src={panPreview.url}
                                alt="PAN preview"
                                className={`w-full h-full object-cover rounded ${uploadingFile === "pan_card_url" ? "opacity-50" : ""}`}
                              />
                            )}
                            {uploadingFile === "pan_card_url" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded">
                                <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 z-10"
                              onClick={() => handleRemoveFile("pan_card_url")}
                              disabled={uploadingFile === "pan_card_url"}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
              */}

                    {/* Cancelled Cheque Upload */}
              {/*
                    <div className="space-y-2">
                      <FormLabel>Cancelled Cheque</FormLabel>
                      <div className="space-y-2">
                        {!chequePreview && (
                          <Input
                            ref={chequeFileRef}
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                handleFileUpload(file, "cancelled_cheque_url")
                              }
                            }}
                            disabled={uploadingFile === "cancelled_cheque_url"}
                          />
                        )}
                        {chequePreview && (
                          <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted">
                            {chequePreview.isPdf ? (
                              <IconFileTypePdf className={`w-40 h-40 text-red-600 ${uploadingFile === "cancelled_cheque_url" ? "opacity-50" : ""}`} />
                            ) : (
                              <img
                                src={chequePreview.url}
                                alt="Cheque preview"
                                className={`w-full h-full object-cover rounded ${uploadingFile === "cancelled_cheque_url" ? "opacity-50" : ""}`}
                              />
                            )}
                            {uploadingFile === "cancelled_cheque_url" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded">
                                <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 z-10"
                              onClick={() => handleRemoveFile("cancelled_cheque_url")}
                              disabled={uploadingFile === "cancelled_cheque_url"}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              */}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    // Clean up blob URLs (only if they're blob URLs)
                    if (profilePicPreview && profilePicPreview.startsWith("blob:")) {
                      URL.revokeObjectURL(profilePicPreview)
                    }
                    if (agreementPreview && agreementPreview.url.startsWith("blob:")) {
                      URL.revokeObjectURL(agreementPreview.url)
                    }
                    if (aadharPreview && aadharPreview.url.startsWith("blob:")) {
                      URL.revokeObjectURL(aadharPreview.url)
                    }
                    if (panPreview && panPreview.url.startsWith("blob:")) {
                      URL.revokeObjectURL(panPreview.url)
                    }
                    if (chequePreview && chequePreview.url.startsWith("blob:")) {
                      URL.revokeObjectURL(chequePreview.url)
                    }

                    form.reset()
                    setProfilePicPreview(null)
                    setAgreementPreview(null)
                    setAadharPreview(null)
                    setPanPreview(null)
                    setChequePreview(null)
                    onOpenChange(false)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="black" disabled={isSubmitting || isLoading}>
                  {isSubmitting ? <Spinner className="w-4 h-4" /> : teacherId ? "Update Teacher" : "Create Teacher"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
};