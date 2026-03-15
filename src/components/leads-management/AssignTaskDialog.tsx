"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { createTask, type CreateTaskPayload } from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"

// --- Helper function to send task to n8n (Slack Webhook) ---
async function syncTaskToWebhook(payload: any) {
  try {
    // Note: Make sure your n8n Webhook node is using this exact URL path
    const response = await fetch("https://n8n.supersheldon.com/webhook/Task_assign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      console.warn("n8n Webhook returned an error, but app will continue.")
    }
  } catch (error) {
    // We catch and log this error so that if n8n goes down, 
    // it doesn't stop your main app from creating the task in your database!
    console.error("Failed to sync task to n8n:", error)
  }
}

const assignTaskSchema = z.object({
  assigned_to: z.string().min(1, "Please select an agent"),
  date: z.date({ message: "Date is required" }),
  time: z.string().min(1, "Time is required"),
  priority: z.enum(["high", "medium", "low"]),
  comment: z.string().optional(),
})

type AssignTaskFormValues = z.infer<typeof assignTaskSchema>

type AssignTaskDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  leadId: string
  studentName: string
  leadIdDisplay?: string
  onSuccess?: () => void
}

export function AssignTaskDialog({
  open,
  onOpenChange,
  leadId,
  studentName,
  leadIdDisplay,
  onSuccess,
}: AssignTaskDialogProps) {
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [loadingUsers, setLoadingUsers] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"
  const currentUserId = Cookies.get("auth_user_id") ?? ""
  const isAdmin = (Cookies.get("auth_is_admin") ?? "false") === "true"
  const isManager = (Cookies.get("auth_is_manager") ?? "false") === "true"
  const isSalesMember = !isAdmin && !isManager
  const currentUserName = Cookies.get("auth_user_name") ?? ""

  const form = useForm<AssignTaskFormValues>({
    resolver: zodResolver(assignTaskSchema),
    defaultValues: {
      assigned_to: "",
      date: undefined,
      time: "",
      priority: "medium",
      comment: "",
    },
  })

  React.useEffect(() => {
    if (open && token && (isAdmin || isManager)) {
      const loadUsers = async () => {
        try {
          setLoadingUsers(true)
          const response = await fetchUsers(
            { page: 1, limit: 1000 },
            token,
            tokenType
          )

          let filteredUsers = response.users ?? []

          if (isManager && !isAdmin) {
            const currentUser = filteredUsers.find((u) => u.id === currentUserId)
            if (currentUser) {
              const salesMembers = filteredUsers.filter(
                (u) => u.sales_manager_id === currentUserId
              )
              filteredUsers = [currentUser, ...salesMembers]
            } else {
              filteredUsers = response.users ?? []
            }
          }

          setUsers(filteredUsers)
        } catch (err) {
          console.error("Failed to load users:", err)
          toast.error("Failed to load users")
        } finally {
          setLoadingUsers(false)
        }
      }
      void loadUsers()
    }
  }, [open, token, tokenType, isAdmin, isManager, currentUserId])

  React.useEffect(() => {
    if (open) {
      if (isSalesMember && currentUserId) {
        form.reset({
          assigned_to: currentUserId,
          date: undefined,
          time: "",
          priority: "medium",
          comment: "",
        })
      } else {
        form.reset({
          assigned_to: "",
          date: undefined,
          time: "",
          priority: "medium",
          comment: "",
        })
      }
    }
  }, [open, form, isSalesMember, currentUserId])

  const onSubmit = async (data: AssignTaskFormValues) => {
    if (!token) {
      toast.error("Authentication token missing. Please log in again.")
      return
    }

    setIsSubmitting(true)

    try {
      const dateTime = new Date(data.date)
      const [hours, minutes] = data.time.split(":")
      dateTime.setHours(parseInt(hours, 10))
      dateTime.setMinutes(parseInt(minutes, 10))
      dateTime.setSeconds(0)
      dateTime.setMilliseconds(0)

      const assignedTo = isSalesMember ? currentUserId : (data.assigned_to || undefined)

      // Find the name of the assigned user to pass to n8n Slack Webhook
      const assignedUserObj = users.find(u => u.id === assignedTo)
      const assignedUserName = assignedUserObj ? assignedUserObj.full_name : currentUserName

      const safeStudentName =
        (studentName && studentName.trim().length > 0)
          ? studentName.trim()
          : (leadIdDisplay ? `Lead ${leadIdDisplay}` : "Lead Task")

      // Payload for your Python Backend Database
      const payload: CreateTaskPayload = {
        lead_id: leadId,
        student_name: safeStudentName,
        due_date: dateTime.toISOString(),
        priority: data.priority,
        status: "pending", 
        comment: data.comment || undefined,
        assigned_to: assignedTo,
      }

      // Data specifically formatted for a beautiful Slack message
      const n8nPayload = {
        student_name: safeStudentName,
        assigned_to_name: assignedUserName,
        priority: data.priority.toUpperCase(),
        comment: data.comment || "No additional comments",
        // Format the date nicely for Slack (e.g., "Oct 25, 2025 at 2:30 PM")
        due_date: format(dateTime, "MMM d, yyyy 'at' h:mm a"), 
      }

      // --- EXECUTE BOTH IN PARALLEL ---
      await Promise.all([
        createTask(payload, token, tokenType),
        syncTaskToWebhook(n8nPayload)
      ])

      toast.success("Task assigned successfully")
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to assign task"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Assign Task</DialogTitle>
          <DialogDescription>
            Lead: {studentName} {leadIdDisplay && `(#${leadIdDisplay})`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {(isAdmin || isManager) ? (
              <FormField
                control={form.control}
                name="assigned_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Assign To Agent <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={loadingUsers}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={loadingUsers ? "Loading..." : "Select agent"}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.length === 0 ? (
                          <div className="px-2 py-1.5 text-sm text-muted-foreground">
                            {loadingUsers ? "Loading agents..." : "No agents found"}
                          </div>
                        ) : (
                          users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.full_name} ({user.user_name})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="assigned_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Assign To Agent
                    </FormLabel>
                    <FormControl>
                      <Input
                        value={currentUserName || "Current User"}
                        disabled
                        className="bg-muted"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>
                      Date <span className="text-destructive">*</span>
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
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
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
                name="time"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>
                      Time <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <TimePicker
                        value={field.value}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Priority <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="w-full">
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Comment</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes or instructions..."
                      className="resize-none"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Assigning..." : "Assign Task"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}