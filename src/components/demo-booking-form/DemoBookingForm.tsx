"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { useSearchParams } from "next/navigation"
import { IconCalendar, IconCheck, IconRefresh } from "@tabler/icons-react"
import { fetchLeadManagement, getLeadById, bookDemo, type LeadManage } from "@/services/leadsService"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// Form Schema
const demoBookingFormSchema = z.object({
  // Agent Information
  agentName: z.string().min(1, "Agent name is required"),

  // Student Details
  studentName: z.string().min(1, "Student name is required"),
  studentEmail: z.string().email("Invalid email address"),
  countryCode: z.string().min(1, "Country code is required"),
  studentContactNumber: z.string().min(1, "Student contact number is required"),
  isWhatsApp: z.enum(["Yes", "No"], {
    message: "Please select an option",
  }),
  grade: z.string().min(1, "Grade is required"),
  school: z.string().min(1, "School is required"),
  country: z.string().min(1, "Country is required"),
  city: z.string().min(1, "City is required"),
  guardianName: z.string().min(1, "Guardian name is required"),
  guardianRelation: z.string().min(1, "Guardian's relation is required"),
  previousClassFeedback: z.string().optional(),

  // Demo Class Details
  demoSessionSubject: z.string().min(1, "Demo session subject is required"),
  demoClassDate: z.date({
    message: "Demo class date is required",
  }),
  demoClassTime: z.string().min(1, "Demo class time is required"),
  studentTimeZone: z.string().min(1, "Student time zone is required"),
  preferredTopic: z.string().min(1, "Preferred topic is required"),
  conversationWithParents: z.string().min(1, "Please mention your conversation with parents"),
})

type DemoBookingFormValues = z.infer<typeof demoBookingFormSchema>
/* -------------------------------------------------------------------------- */
/* n8n Webhook Helper                                                         */
/* -------------------------------------------------------------------------- */

async function postToN8n(payload: any) {
  const response = await fetch(
    "https://n8n.supersheldon.com/webhook/demo-sync",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  )

  if (!response.ok) {
    throw new Error("Failed to sync with n8n")
  }

  // Read the raw text first instead of assuming it's JSON
  const responseText = await response.text()

  try {
    // Try to parse it as JSON if it's not empty
    return responseText ? JSON.parse(responseText) : {}
  } catch (error) {
    // If it fails to parse (because n8n just sent plain text), return safely
    console.log("n8n responded with non-JSON text:", responseText)
    return { message: responseText }
  }
}

export function DemoBookingForm() {
  const searchParams = useSearchParams()
  const [leads, setLeads] = React.useState<LeadManage[]>([])
  const [loadingLeads, setLoadingLeads] = React.useState(false)
  const [loadingStudentData, setLoadingStudentData] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [hasAutoSelected, setHasAutoSelected] = React.useState(false)

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"
  const currentUserName = Cookies.get("auth_user_name") ?? ""
  const currentUserFullName = Cookies.get("auth_user_full_name") ?? ""

  // Get leadId from query parameter
  const leadIdFromUrl = searchParams.get("leadId")

  const form = useForm<DemoBookingFormValues>({
    resolver: zodResolver(demoBookingFormSchema),
    defaultValues: {
      agentName: currentUserFullName || currentUserName || "",
      studentName: "",
      studentEmail: "",
      countryCode: "",
      studentContactNumber: "",
      isWhatsApp: undefined,
      grade: "",
      school: "",
      country: "",
      city: "",
      guardianName: "",
      guardianRelation: "",
      previousClassFeedback: "",
      demoSessionSubject: "",
      demoClassDate: undefined,
      demoClassTime: "",
      studentTimeZone: "",
      preferredTopic: "",
      conversationWithParents: "",
    },
  })

  // Load leads for student name dropdown
  React.useEffect(() => {
    const loadLeads = async () => {
      try {
        setLoadingLeads(true)
        const response = await fetchLeadManagement(token, tokenType, {
          page: 1,
          limit: 1000, // Fetch all leads for the dropdown
        })
        setLeads(response.data ?? [])
      } catch (err) {
        console.error("Failed to load leads:", err)
        toast.error("Failed to load student list")
      } finally {
        setLoadingLeads(false)
      }
    }
    if (token) {
      void loadLeads()
    }
  }, [token, tokenType])


  // Update agent name when user info is available
  React.useEffect(() => {
    if (currentUserFullName || currentUserName) {
      form.setValue("agentName", currentUserFullName || currentUserName)
    }
  }, [currentUserFullName, currentUserName, form])

  // Helper function to get country code based on country
  const getCountryCode = (country: string): string => {
    const countryLower = country.toLowerCase().trim()
    if (countryLower === "united kingdom" || countryLower === "uk") {
      return "+44"
    }
    if (countryLower === "australia" || countryLower === "aus") {
      return "+61"
    }
    return ""
  }

  // Watch country field and auto-set country code
  const countryValue = form.watch("country")
  React.useEffect(() => {
    if (countryValue && !loadingStudentData) {
      const countryCode = getCountryCode(countryValue)
      if (countryCode) {
        form.setValue("countryCode", countryCode)
      }
    }
  }, [countryValue, form, loadingStudentData])

  // Handle student selection and fetch data
  const handleStudentSelect = React.useCallback(async (leadId: string) => {
    if (!leadId) {
      form.setValue("studentName", "")
      // Clear all student-related fields
      form.setValue("studentEmail", "")
      form.setValue("grade", "")
      form.setValue("country", "")
      form.setValue("guardianName", "")
      form.setValue("countryCode", "")
      form.setValue("studentContactNumber", "")
      form.setValue("guardianRelation", "")
      return
    }

    try {
      setLoadingStudentData(true)
      const response = await getLeadById(leadId, token, tokenType)
      const lead = response.data

      // Pre-fill form with student data
      form.setValue("studentName", lead.student_name || "")
      form.setValue("studentEmail", lead.email || "")
      form.setValue("grade", lead.grade || "")
      form.setValue("country", lead.country || "")
      form.setValue("guardianName", lead.parent_name || "")

      // Set country code based on country
      if (lead.country) {
        const countryCode = getCountryCode(lead.country)
        if (countryCode) {
          form.setValue("countryCode", countryCode)
        }
      }

      // Extract phone number and country code
      if (lead.phone) {
        const phone = lead.phone.trim()
        // Try to extract country code (common formats: +44, +61, etc.)
        if (phone.startsWith("+")) {
          // Get country code from country first
          const countryCodeFromCountry = lead.country ? getCountryCode(lead.country) : ""

          if (countryCodeFromCountry) {
            // If we have a country code, remove it from the phone number
            form.setValue("countryCode", countryCodeFromCountry)
            // Remove country code from phone (e.g., +44 from +447466649883)
            const phoneWithoutCode = phone
              .replace(new RegExp(`^\\${countryCodeFromCountry.replace("+", "\\+")}`), "")
              .replace(/\s/g, "")
            form.setValue("studentContactNumber", phoneWithoutCode)
          } else {
            // Try to extract country code from phone number
            // Match patterns: +44, +61, +1, etc. (1-4 digits after +)
            const match = phone.match(/^(\+\d{1,4})(\d+)$/)
            if (match) {
              const extractedCountryCode = match[1]
              const phoneNumber = match[2].replace(/\s/g, "")
              form.setValue("countryCode", extractedCountryCode)
              form.setValue("studentContactNumber", phoneNumber)
            } else {
              // Fallback: try to match with spaces
              const matchWithSpaces = phone.match(/^(\+\d{1,4})\s*(.+)$/)
              if (matchWithSpaces) {
                form.setValue("countryCode", matchWithSpaces[1])
                form.setValue("studentContactNumber", matchWithSpaces[2].replace(/\s/g, ""))
              } else {
                form.setValue("studentContactNumber", phone.replace(/\s/g, ""))
              }
            }
          }
        } else {
          // No + prefix, just set the number
          form.setValue("studentContactNumber", phone.replace(/\s/g, ""))
        }
      }

      // Set guardian relation to "Parent" if parent_name exists
      if (lead.parent_name) {
        form.setValue("guardianRelation", "Parent")
      }

      toast.success("Student data loaded successfully")
    } catch (err) {
      console.error("Failed to load student data:", err)
      toast.error("Failed to load student data")
    } finally {
      setLoadingStudentData(false)
    }
  }, [token, tokenType, form])

  // Auto-select student and fetch data when leadId is in URL
  React.useEffect(() => {
    if (leadIdFromUrl && leads.length > 0 && !hasAutoSelected && !loadingStudentData) {
      const lead = leads.find((l) => l._id === leadIdFromUrl)
      if (lead) {
        setHasAutoSelected(true)
        // Set the student name in the form
        form.setValue("studentName", lead.student_name)
        // Automatically fetch and pre-fill the student data
        handleStudentSelect(leadIdFromUrl)
      } else {
        toast.error("Student not found")
      }
    }
  }, [leadIdFromUrl, leads, hasAutoSelected, loadingStudentData, handleStudentSelect, form])

  const onSubmit = async (data: DemoBookingFormValues) => {
    try {
      setIsSubmitting(true)

      // Get the selected lead ID
      const selectedLeadId = leads.find((l) => l.student_name === data.studentName)?._id

      if (!selectedLeadId) {
        toast.error("Please select a valid student")
        return
      }

      // Format the date to YYYY-MM-DD
      const formattedDate = format(data.demoClassDate, "yyyy-MM-dd")

      // Map form data to API payload with snake_case naming
      // Only send NEW fields that don't already exist in the lead
      // Existing lead fields: _id, leadId, assigned_to, student_name, parent_name, email, phone, grade, country, etc.
      // New demo booking fields only (excluding duplicates):
      const payload = {
        agent_name: data.agentName,
        city: data.city,
        conversation_with_parents: data.conversationWithParents,
        country_code: data.countryCode,
        demo_date: formattedDate,
        demo_session_subject: data.demoSessionSubject,
        demo_time: data.demoClassTime,
        guardian_name: data.guardianName,
        guardian_relation: data.guardianRelation,
        is_whatsapp: data.isWhatsApp,
        preferred_topic: data.preferredTopic,
        previous_class_feedback: data.previousClassFeedback || undefined,
        school: data.school,
        student_time_zone: data.studentTimeZone,
        // Excluded: student_contact_number (duplicate of phone)
        // Excluded: student_email (duplicate of email)
      }

      console.log("🔵 [onSubmit] Submitting demo booking:", {
        leadId: selectedLeadId,
        payload,
      })

      const result = await bookDemo(selectedLeadId, payload, token, tokenType)
       // 2️⃣ n8n webhook sync
      await postToN8n({
        lead_id: selectedLeadId,
        agent_name: data.agentName,
        student_name: data.studentName,
        student_email: data.studentEmail,
        phone: `${data.studentContactNumber}`,
        grade: data.grade,
        school: data.school,
        country: data.country,
        city: data.city,
        guardian_name: data.guardianName,
        guardian_relation: data.guardianRelation,
        is_whatsapp: data.isWhatsApp,
        demo_date: formattedDate,
        demo_time: data.demoClassTime,
        subject: data.demoSessionSubject,
        time_zone: data.studentTimeZone,
        preferred_topic: data.preferredTopic,
        conversation_with_parents: data.conversationWithParents,
      })

      toast.success(result.message || "Demo booking submitted successfully!")

      // Reset form after successful submission
      form.reset()

      // Reset to default agent name
      if (currentUserFullName || currentUserName) {
        form.setValue("agentName", currentUserFullName || currentUserName)
      }
    } catch (err) {
      console.error("🔴 [onSubmit] Demo booking failed:", err)
      const message = err instanceof Error ? err.message : "Failed to submit demo booking."
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleCancel() {
    form.reset()
    // TODO: Handle cancel action
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Agent Information */}
        <Card>
          <CardHeader>
            <CardTitle>Agent Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="agentName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Agent Name <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter agent name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Student Details */}
        <Card>
          <CardHeader>
            <CardTitle>Student Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="studentName"
              render={({ field }) => {
                const selectedLeadId = leads.find((l) => l.student_name === field.value)?._id || ""
                return (
                <FormItem>
                  <FormLabel>
                    Student Name <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                      <Select
                        onValueChange={(value) => {
                          // Store the lead ID, but display the student name
                          const selectedLead = leads.find((l) => l._id === value)
                          if (selectedLead) {
                            field.onChange(selectedLead.student_name)
                            // Automatically call API when student is selected
                            handleStudentSelect(value)
                          }
                        }}
                        value={selectedLeadId}
                        disabled={loadingLeads || loadingStudentData}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder={loadingLeads ? "Loading students..." : "Select student"} />
                        </SelectTrigger>
                        <SelectContent className="w-full">
                          {leads.length === 0 && !loadingLeads ? (
                            <SelectItem value="no_results" disabled>No students found</SelectItem>
                          ) : (
                            leads.map((lead) => (
                              <SelectItem key={lead._id} value={lead._id}>
                                {lead.student_name} ({lead.leadId})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
                )
              }}
            />

            <FormField
              control={form.control}
              name="studentEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Student Email ID <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    {loadingStudentData ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                    <Input
                      type="email"
                      placeholder="Enter student email"
                      {...field}
                    />
                    )}
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="countryCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Country Code <span className="text-destructive">*</span>
                    </FormLabel>
                    {loadingStudentData ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                    <Select
                      onValueChange={field.onChange}
                        value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select country code" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="w-full">
                        <SelectItem value="+44">+44 (UK)</SelectItem>
                          <SelectItem value="+61">+61 (AUS)</SelectItem>
                      </SelectContent>
                    </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="studentContactNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Student Contact Number{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {loadingStudentData ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                      <Input
                        placeholder="e.g. 7700900001"
                        {...field}
                      />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="isWhatsApp"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>
                    Is this no. in WhatsApp?{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-row space-x-6"
                    >
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="Yes" />
                        </FormControl>
                        <FormLabel className="font-normal">Yes</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="No" />
                        </FormControl>
                        <FormLabel className="font-normal">No</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="grade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Grade <span className="text-destructive">*</span>
                    </FormLabel>
                    {loadingStudentData ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                    <Select
                      onValueChange={field.onChange}
                        value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select grade" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="w-full">
                        <SelectItem value="Grade 1">Grade 1</SelectItem>
                        <SelectItem value="Grade 2">Grade 2</SelectItem>
                        <SelectItem value="Grade 3">Grade 3</SelectItem>
                        <SelectItem value="Grade 4">Grade 4</SelectItem>
                        <SelectItem value="Grade 5">Grade 5</SelectItem>
                        <SelectItem value="Grade 6">Grade 6</SelectItem>
                        <SelectItem value="Grade 7">Grade 7</SelectItem>
                        <SelectItem value="Grade 8">Grade 8</SelectItem>
                        <SelectItem value="Grade 9">Grade 9</SelectItem>
                        <SelectItem value="Grade 10">Grade 10</SelectItem>
                        <SelectItem value="Grade 11">Grade 11</SelectItem>
                        <SelectItem value="Grade 12">Grade 12</SelectItem>
                      </SelectContent>
                    </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="school"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      School <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {loadingStudentData ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                      <Input placeholder="Enter school name" {...field} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Country <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {loadingStudentData ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                      <Input placeholder="Enter country" {...field} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      City <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {loadingStudentData ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                      <Input placeholder="Enter city" {...field} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="guardianName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Guardian Name <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {loadingStudentData ? (
                        <Skeleton className="h-10 w-full" />
                      ) : (
                      <Input placeholder="Enter guardian name" {...field} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="guardianRelation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Guardian&apos;s Relation{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    {loadingStudentData ? (
                      <Skeleton className="h-10 w-full" />
                    ) : (
                    <Select
                      onValueChange={field.onChange}
                        value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select relation" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="w-full">
                        <SelectItem value="Father">Father</SelectItem>
                        <SelectItem value="Mother">Mother</SelectItem>
                        <SelectItem value="Guardian">Guardian</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="previousClassFeedback"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Previous Class Feedback</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter previous class feedback (optional)"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Demo Class Details */}
        <Card>
          <CardHeader>
            <CardTitle>Demo Class Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="demoSessionSubject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Demo Session Subject{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="w-full">
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="Mathematics">Mathematics</SelectItem>
                      <SelectItem value="Verbal reasoning">
                        Verbal reasoning
                      </SelectItem>
                      <SelectItem value="Non Verbal reasoning">
                        Non Verbal reasoning
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="demoClassDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>
                      Demo Class Date{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>mm/dd/yyyy</span>
                            )}
                            <IconCalendar className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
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
                name="demoClassTime"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>
                      Demo Class Time{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <TimePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="--:--"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="studentTimeZone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Student Time Zone{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select time zone" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="GMT">GMT (UK)</SelectItem>
                      <SelectItem value="EST">EST (US EAST)</SelectItem>
                      <SelectItem value="PST">PST (US WEST)</SelectItem>
                      <SelectItem value="IST">IST (India)</SelectItem>
                      <SelectItem value="GST">GST (UAE)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="preferredTopic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Preferred Topic for Demo Session{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter preferred topic"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="conversationWithParents"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Mention Your Conversation with Parents in Detail{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter conversation details"
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button type="submit" className="bg-black hover:bg-primary/90" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Demo Booking"}
          </Button>
        </div>
      </form>
    </Form>
  )
};