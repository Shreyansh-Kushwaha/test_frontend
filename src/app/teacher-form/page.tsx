"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "react-hot-toast"
import { format } from "date-fns"
import { IconCalendar, IconLoader2, IconX } from "@tabler/icons-react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { createTeacher, uploadFile, type CreateTeacherPayload } from "@/services/teacherService"
import { createUser, fetchUsers, updateUser } from "@/services/userService"

const teacherFormSchema = z.object({
  teacher_name: z.string().min(1, "Teacher name is required"),
  teacher_email: z.string().email("Invalid email address").min(1, "Email is required"),
  teacher_contact_number: z.string().min(1, "Contact number is required"),
  country_code: z.string().min(1, "Country code is required"),
  date_of_birth: z.date().optional().or(z.string().optional()),
  subjects: z.array(z.string()).min(1, "At least one subject is required"),
  grades: z.array(z.string()).min(1, "At least one grade is required"),
  gender: z.enum(["M", "F", "O"]),
  joined_on: z.date().optional().or(z.string().optional()),
  aadhar_card_number: z.string().optional(),
  pan_card_number: z.string().optional(),
  bank_account_holder_name: z.string().optional(),
  bank_account_number: z.string().optional(),
  bank_ifsc_code: z.string().optional(),
  bank_name: z.string().optional(),
  upi_id: z.string().optional(),
  linkedin_profile_link: z.string().url("Invalid URL").optional().or(z.literal("")),
  profile_pic_url: z.string().optional(),
  agreement: z.string().optional(),
  agreement_file_url: z.string().optional(),
  aadhar_file_url: z.string().optional(),
  cancelled_cheque_url: z.string().optional(),
  pan_card_url: z.string().optional(),
})

type TeacherFormValues = z.infer<typeof teacherFormSchema>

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
]

const GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]

const COUNTRY_CODES = [
  { value: "+91", label: "+91 (India)" },
  { value: "+92", label: "+92 (Pakistan)" },
  { value: "+1", label: "+1 (USA/Canada)" },
  { value: "+44", label: "+44 (UK)" },
  { value: "+61", label: "+61 (Australia)" },
  { value: "+971", label: "+971 (UAE)" },
]

function generatePassword(length = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*"
  let out = ""
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

function slugifyUsername(input: string) {
  const base = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\\.+|\\.+$/g, "")
  return base.length > 0 ? base : "teacher"
}

export default function TeacherFormPage() {
  const [token, setToken] = React.useState("")
  const [tokenType, setTokenType] = React.useState("Bearer")

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [selectedSubject, setSelectedSubject] = React.useState<string>("")
  const [selectedGrades, setSelectedGrades] = React.useState<string[]>([])
  const [submitted, setSubmitted] = React.useState(false)
  const [uploadingFile, setUploadingFile] = React.useState<string | null>(null)

  const [profilePicPreview, setProfilePicPreview] = React.useState<string | null>(null)
  const [agreementPreview, setAgreementPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [aadharPreview, setAadharPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [panPreview, setPanPreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)
  const [chequePreview, setChequePreview] = React.useState<{ url: string; isPdf: boolean } | null>(null)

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

  const form = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherFormSchema),
    defaultValues: {
      teacher_name: "",
      teacher_email: "",
      teacher_contact_number: "",
      country_code: "",
      date_of_birth: undefined,
      subjects: [],
      grades: [],
      gender: "M",
      joined_on: undefined,
      aadhar_card_number: "",
      pan_card_number: "",
      bank_account_holder_name: "",
      bank_account_number: "",
      bank_ifsc_code: "",
      bank_name: "",
      upi_id: "",
      linkedin_profile_link: "",
      profile_pic_url: "",
      agreement: "",
      agreement_file_url: "",
      aadhar_file_url: "",
      cancelled_cheque_url: "",
      pan_card_url: "",
    },
  })

  const watchedGrades = form.watch("grades")

  // Read auth token from URL query string (client-only).
  React.useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    setToken(sp.get("token") ?? "")
    setTokenType(sp.get("tokenType") ?? "Bearer")
  }, [])

  React.useEffect(() => {
    return () => {
      if (profilePicPreview?.startsWith("blob:")) URL.revokeObjectURL(profilePicPreview)
      if (agreementPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(agreementPreview.url)
      if (aadharPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(aadharPreview.url)
      if (panPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(panPreview.url)
      if (chequePreview?.url?.startsWith("blob:")) URL.revokeObjectURL(chequePreview.url)
    }
  }, [profilePicPreview, agreementPreview, aadharPreview, panPreview, chequePreview])

  const handleFileUpload = async (
    file: File,
    fieldName: "profile_pic_url" | "agreement_file_url" | "aadhar_file_url" | "pan_card_url" | "cancelled_cheque_url"
  ) => {
    if (!file) return

    if (!token) {
      toast.error("This form link is missing authorization token.")
      return
    }

    const previewUrl = URL.createObjectURL(file)
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    const preview = { url: previewUrl, isPdf }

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

      form.setValue(fieldName, result.file_url, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })

      setUploadedUrls((prev) => ({ ...prev, [fieldName]: result.file_url }))
      toast.success("File uploaded successfully")
    } catch (err) {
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

  const handleRemoveFile = (
    fieldName: "profile_pic_url" | "agreement_file_url" | "aadhar_file_url" | "pan_card_url" | "cancelled_cheque_url"
  ) => {
    if (fieldName === "profile_pic_url" && profilePicPreview) {
      if (profilePicPreview.startsWith("blob:")) URL.revokeObjectURL(profilePicPreview)
      setProfilePicPreview(null)
      form.setValue("profile_pic_url", "")
      if (profilePicFileRef.current) profilePicFileRef.current.value = ""
      setUploadedUrls((p) => ({ ...p, profile_pic_url: "" }))
    } else if (fieldName === "agreement_file_url" && agreementPreview) {
      if (agreementPreview.url.startsWith("blob:")) URL.revokeObjectURL(agreementPreview.url)
      setAgreementPreview(null)
      form.setValue("agreement_file_url", "")
      if (agreementFileRef.current) agreementFileRef.current.value = ""
      setUploadedUrls((p) => ({ ...p, agreement_file_url: "" }))
    } else if (fieldName === "aadhar_file_url" && aadharPreview) {
      if (aadharPreview.url.startsWith("blob:")) URL.revokeObjectURL(aadharPreview.url)
      setAadharPreview(null)
      form.setValue("aadhar_file_url", "")
      if (aadharFileRef.current) aadharFileRef.current.value = ""
      setUploadedUrls((p) => ({ ...p, aadhar_file_url: "" }))
    } else if (fieldName === "pan_card_url" && panPreview) {
      if (panPreview.url.startsWith("blob:")) URL.revokeObjectURL(panPreview.url)
      setPanPreview(null)
      form.setValue("pan_card_url", "")
      if (panFileRef.current) panFileRef.current.value = ""
      setUploadedUrls((p) => ({ ...p, pan_card_url: "" }))
    } else if (fieldName === "cancelled_cheque_url" && chequePreview) {
      if (chequePreview.url.startsWith("blob:")) URL.revokeObjectURL(chequePreview.url)
      setChequePreview(null)
      form.setValue("cancelled_cheque_url", "")
      if (chequeFileRef.current) chequeFileRef.current.value = ""
      setUploadedUrls((p) => ({ ...p, cancelled_cheque_url: "" }))
    }
  }

  const handleAddSubjectGradePair = () => {
    const subject = selectedSubject
    const gradesToAdd = selectedGrades

    if (!subject || gradesToAdd.length === 0) {
      toast.error("Please select subject and at least one grade.")
      return
    }

    const subjects = form.getValues("subjects") ?? []
    const grades = form.getValues("grades") ?? []

    const uniqueGradesToAdd = Array.from(new Set(gradesToAdd))
    const duplicates = uniqueGradesToAdd.filter((g) => subjects.some((s, idx) => s === subject && grades[idx] === g))
    const finalGradesToAdd = uniqueGradesToAdd.filter((g) => !duplicates.includes(g))

    if (finalGradesToAdd.length === 0) {
      toast.error("Selected subject & grade(s) are already added.")
      return
    }

    form.setValue("subjects", [...subjects, ...finalGradesToAdd.map(() => subject)], { shouldDirty: true, shouldTouch: true, shouldValidate: true })
    form.setValue("grades", [...grades, ...finalGradesToAdd], { shouldDirty: true, shouldTouch: true, shouldValidate: true })

    setSelectedSubject("")
    setSelectedGrades([])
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

  const onSubmit = async (data: TeacherFormValues) => {
    try {
      setIsSubmitting(true)

      const payload: CreateTeacherPayload = {
        teacher_name: data.teacher_name,
        teacher_email: data.teacher_email,
        teacher_contact_number: data.teacher_contact_number,
        country_code: data.country_code,
        date_of_birth:
          data.date_of_birth && typeof data.date_of_birth === "object"
            ? format(data.date_of_birth, "yyyy-MM-dd")
            : data.date_of_birth || undefined,
        subjects: data.subjects,
        grades: data.grades,
        status: "Active",
        gender: data.gender as "M" | "F" | "O",
        joined_on:
          data.joined_on && typeof data.joined_on === "object"
            ? format(data.joined_on, "MMMM yyyy")
            : data.joined_on || undefined,
        aadhar_card_number: data.aadhar_card_number || undefined,
        pan_card_number: data.pan_card_number || undefined,
        bank_account_holder_name: data.bank_account_holder_name || undefined,
        bank_account_number: data.bank_account_number || undefined,
        bank_ifsc_code: data.bank_ifsc_code || undefined,
        bank_name: data.bank_name || undefined,
        upi_id: data.upi_id || undefined,
        linkedin_profile_link: data.linkedin_profile_link || undefined,
        agreement: data.agreement || undefined,
      }

      if (uploadedUrls.profile_pic_url) payload.profile_pic_url = uploadedUrls.profile_pic_url
      if (uploadedUrls.agreement_file_url) payload.agreement_file_url = uploadedUrls.agreement_file_url
      if (uploadedUrls.aadhar_file_url) payload.aadhar_file_url = uploadedUrls.aadhar_file_url
      if (uploadedUrls.pan_card_url) payload.pan_card_url = uploadedUrls.pan_card_url
      if (uploadedUrls.cancelled_cheque_url) payload.cancelled_cheque_url = uploadedUrls.cancelled_cheque_url

      if (!token) {
        throw new Error("Authorization token is missing.")
      }

      const createdTeacher = await createTeacher(payload, token, tokenType)
      const teacherId = createdTeacher?.data?._id

      // Also create/link a Member Management entry (User) for this teacher.
      if (teacherId) {
        try {
          const email = data.teacher_email.trim()
          const phoneNumber = `${data.country_code}${data.teacher_contact_number}`.trim()

          const existing = await fetchUsers(
            { page: 1, limit: 25, search: email },
            token,
            tokenType
          )

          const matched = (existing.users ?? []).find(
            (u) => (u.email ?? "").toLowerCase() === email.toLowerCase()
          )

          if (matched) {
            await updateUser(
              matched.id,
              {
                full_name: data.teacher_name,
                phone_number: phoneNumber,
                designation: "Teacher",
                is_admin: false,
                is_manager: false,
                is_teacher: true,
                teacher_id: teacherId,
              },
              token,
              tokenType
            )
          } else {
            const base = slugifyUsername(email.split("@")[0] ?? data.teacher_name)
            const suffix = Math.floor(Math.random() * 900 + 100) // 100-999
            const username = `${base}.${suffix}`

            await createUser(
              {
                full_name: data.teacher_name,
                user_name: username,
                email,
                password: generatePassword(),
                phone_number: phoneNumber,
                designation: "Teacher",
                is_admin: false,
                is_manager: false,
                is_teacher: true,
                teacher_id: teacherId,
              },
              token,
              tokenType
            )
          }
        } catch (err) {
          // Teacher was created successfully, but member link failed.
          console.error("Failed to create/link member for teacher:", err)
          const msg = err instanceof Error ? err.message : "Failed to add teacher in member management."
          toast.error(msg)
        }
      }

      toast.success("Teacher created successfully!")
      setSubmitted(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create teacher."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-6">
        <Card className="w-full max-w-xl">
          <CardHeader>
            <CardTitle>Submitted Successfully</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Thanks! Your teacher details have been submitted.
            </p>
            <Button
              className="bg-black text-white"
              onClick={() => {
                form.reset()
                setSelectedSubject("")
                setSelectedGrades([])
                setUploadedUrls({
                  profile_pic_url: "",
                  agreement_file_url: "",
                  aadhar_file_url: "",
                  pan_card_url: "",
                  cancelled_cheque_url: "",
                })
                if (profilePicPreview?.startsWith("blob:")) URL.revokeObjectURL(profilePicPreview)
                if (agreementPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(agreementPreview.url)
                if (aadharPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(aadharPreview.url)
                if (panPreview?.url?.startsWith("blob:")) URL.revokeObjectURL(panPreview.url)
                if (chequePreview?.url?.startsWith("blob:")) URL.revokeObjectURL(chequePreview.url)
                setProfilePicPreview(null)
                setAgreementPreview(null)
                setAadharPreview(null)
                setPanPreview(null)
                setChequePreview(null)
                setSubmitted(false)
              }}
            >
              Submit Another
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Teacher Onboarding Form</h1>
          <p className="text-muted-foreground mt-2">
            Fill the details below to create a teacher.
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            <ScrollArea className="max-h-[calc(100vh-200px)]">
              <div className="p-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Basic Details</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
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
                                      selected={
                                        field.value instanceof Date
                                          ? field.value
                                          : field.value
                                            ? new Date(field.value)
                                            : undefined
                                      }
                                      onSelect={(date) => field.onChange(date)}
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
                                      selected={
                                        field.value instanceof Date
                                          ? field.value
                                          : field.value
                                            ? new Date(field.value)
                                            : undefined
                                      }
                                      onSelect={(date) => field.onChange(date)}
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
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Data (Subject & Course)</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <FormLabel>Subject & Grade</FormLabel>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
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

                            <div className="space-y-2 md:col-span-2">
                              <Label className="text-sm text-muted-foreground">Grades</Label>
                              <div className="grid grid-cols-4 md:grid-cols-6 gap-2 border rounded-md p-3">
                                {GRADES.map((g) => (
                                  <div key={g} className="flex items-center gap-2">
                                    <Checkbox
                                      checked={selectedGrades.includes(g)}
                                      onCheckedChange={(checked) => {
                                        setSelectedGrades((prev) => {
                                          if (checked === true) return Array.from(new Set([...prev, g]))
                                          return prev.filter((x) => x !== g)
                                        })
                                      }}
                                    />
                                    <span className="text-sm">{g}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-end">
                              <Button type="button" className="w-full bg-black text-white" onClick={handleAddSubjectGradePair}>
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
                            render={() => (
                              <FormItem className="hidden">
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>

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

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Upload Documents</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-10">
                          {/* Profile Picture Upload */}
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
                                    if (file) void handleFileUpload(file, "profile_pic_url")
                                  }}
                                  disabled={uploadingFile === "profile_pic_url"}
                                />
                              )}
                              {profilePicPreview && (
                                <div className="relative w-40 h-40 border flex items-center justify-center">
                                  <Image
                                    width={200}
                                    height={200}
                                    src={profilePicPreview}
                                    alt="Profile preview"
                                    className={`w-full h-full object-cover ${uploadingFile === "profile_pic_url" ? "opacity-50" : ""}`}
                                  />
                                  {uploadingFile === "profile_pic_url" && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                      <IconLoader2 className="w-6 h-6 text-white animate-spin" />
                                    </div>
                                  )}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 text-white hover:bg-red-600 z-40"
                                    onClick={() => handleRemoveFile("profile_pic_url")}
                                    disabled={uploadingFile === "profile_pic_url"}
                                  >
                                    <IconX className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Agreement Upload */}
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
                                    if (file) void handleFileUpload(file, "agreement_file_url")
                                  }}
                                  disabled={uploadingFile === "agreement_file_url"}
                                />
                              )}
                              {agreementPreview && (
                                <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                                  {agreementPreview.isPdf ? (
                                    <div className="text-sm text-muted-foreground">PDF uploaded</div>
                                  ) : (
                                    <img
                                      src={agreementPreview.url}
                                      alt="Agreement preview"
                                      className={`w-full h-full object-cover ${uploadingFile === "agreement_file_url" ? "opacity-50" : ""}`}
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

                          {/* Aadhar Card Upload */}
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
                                    if (file) void handleFileUpload(file, "aadhar_file_url")
                                  }}
                                  disabled={uploadingFile === "aadhar_file_url"}
                                />
                              )}
                              {aadharPreview && (
                                <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                                  {aadharPreview.isPdf ? (
                                    <div className="text-sm text-muted-foreground">PDF uploaded</div>
                                  ) : (
                                    <img
                                      src={aadharPreview.url}
                                      alt="Aadhar preview"
                                      className={`w-full h-full object-cover ${uploadingFile === "aadhar_file_url" ? "opacity-50" : ""}`}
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

                          {/* PAN Card Upload */}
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
                                    if (file) void handleFileUpload(file, "pan_card_url")
                                  }}
                                  disabled={uploadingFile === "pan_card_url"}
                                />
                              )}
                              {panPreview && (
                                <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                                  {panPreview.isPdf ? (
                                    <div className="text-sm text-muted-foreground">PDF uploaded</div>
                                  ) : (
                                    <img
                                      src={panPreview.url}
                                      alt="PAN preview"
                                      className={`w-full h-full object-cover ${uploadingFile === "pan_card_url" ? "opacity-50" : ""}`}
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

                          {/* Cancelled Cheque Upload */}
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
                                    if (file) void handleFileUpload(file, "cancelled_cheque_url")
                                  }}
                                  disabled={uploadingFile === "cancelled_cheque_url"}
                                />
                              )}
                              {chequePreview && (
                                <div className="relative w-40 h-40 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                                  {chequePreview.isPdf ? (
                                    <div className="text-sm text-muted-foreground">PDF uploaded</div>
                                  ) : (
                                    <img
                                      src={chequePreview.url}
                                      alt="Cheque preview"
                                      className={`w-full h-full object-cover ${uploadingFile === "cancelled_cheque_url" ? "opacity-50" : ""}`}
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

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="submit"
                        className="bg-black text-white"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <span className="inline-flex items-center gap-2">
                            <IconLoader2 className="h-4 w-4 animate-spin" />
                            Submitting...
                          </span>
                        ) : (
                          "Submit"
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

