"use client"
import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { IconEye, IconEyeOff } from "@tabler/icons-react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { fetchTeachers, type Teacher } from "@/services/teacherService"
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
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AddMemberFormValues,
  EditMemberFormValues,
  addMemberSchema,
  editMemberSchema,
} from "./types"

type MemberFormDialogBaseProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isSubmitting?: boolean
  errorMessage?: string | null
}

type MemberFormDialogAddProps = MemberFormDialogBaseProps & {
  mode: "add"
  onSubmit: (data: AddMemberFormValues) => Promise<void> | void
  initialData?: never
}

type MemberFormDialogEditProps = MemberFormDialogBaseProps & {
  mode: "edit"
  onSubmit: (data: EditMemberFormValues) => Promise<void> | void
  initialData?: EditMemberFormValues
}

type MemberFormDialogProps =
  | MemberFormDialogAddProps
  | MemberFormDialogEditProps

export function MemberFormDialog({
  open,
  onOpenChange,
  mode,
  initialData,
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: MemberFormDialogProps) {
  const [showPassword, setShowPassword] = React.useState(false)
  const [salesManagers, setSalesManagers] = React.useState<ApiUser[]>([])
  const [loadingSalesManagers, setLoadingSalesManagers] = React.useState(false)
  const [salesMembers, setSalesMembers] = React.useState<ApiUser[]>([])
  const [loadingSalesMembers, setLoadingSalesMembers] = React.useState(false)
  const [teachers, setTeachers] = React.useState<Teacher[]>([])
  const [loadingTeachers, setLoadingTeachers] = React.useState(false)
  
  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  // Get current logged-in user
  const getCurrentUser = React.useCallback((): ApiUser | null => {
    try {
      const authUserStr = Cookies.get("auth_user")
      if (!authUserStr) return null
      const authUser = JSON.parse(authUserStr) as ApiUser
      return authUser
    } catch {
      return null
    }
  }, [])

  // Get default sales manager ID based on current user
  const getDefaultSalesManagerId = React.useCallback((): string | undefined => {
    const currentUser = getCurrentUser()
    if (!currentUser) return undefined

    // If current user is a Sales Member, use their sales_manager_id
    if (currentUser.designation === "Sales Member" && currentUser.sales_manager_id) {
      return currentUser.sales_manager_id
    }

    // If current user is a Sales Manager, use their own ID
    if (currentUser.designation === "Sales Manager" || currentUser.is_manager) {
      return currentUser.id
    }

    return undefined
  }, [getCurrentUser])

  // Check if current user is a Sales Manager
  const isCurrentUserSalesManager = React.useMemo(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) return false
    // Explicitly check that user is NOT Admin and is a Sales Manager
    return (currentUser.designation === "Sales Manager" || currentUser.is_manager) 
      && currentUser.designation !== "Admin"
  }, [getCurrentUser])

  // Check if current user is an Admin
  const isCurrentUserAdmin = React.useMemo(() => {
    const currentUser = getCurrentUser()
    return currentUser?.designation === "Admin"
  }, [getCurrentUser])

  // Get current Sales Manager's display name
  const currentSalesManagerDisplayName = React.useMemo(() => {
    if (!isCurrentUserSalesManager) return null
    const currentUser = getCurrentUser()
    if (!currentUser) return null
    return `${currentUser.full_name} (${currentUser.user_name})`
  }, [isCurrentUserSalesManager, getCurrentUser])

  const addForm = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      fullName: "",
      email: "",
      username: "",
      phoneNumber: "",
      designation: undefined,
      password: "",
      salesManagerId: undefined,
      salesMemberId: undefined,
      teacherId: undefined,
    },
  })

  const editForm = useForm<EditMemberFormValues>({
    resolver: zodResolver(editMemberSchema),
    defaultValues: {
      fullName: "",
      email: "",
      username: "",
      phoneNumber: "",
      designation: undefined,
      password: "",
      salesManagerId: undefined,
      salesMemberId: undefined,
      teacherId: undefined,
    },
  })

  // Fetch sales managers when dialog opens
  React.useEffect(() => {
    if (open && token) {
      const loadSalesManagers = async () => {
        try {
          setLoadingSalesManagers(true)
          const response = await fetchUsers(
            { page: 1, limit: 1000 },
            token,
            tokenType
          )
          // Filter only Sales Managers
          const managers = (response.users ?? []).filter(
            (user) => user.designation === "Sales Manager" || user.is_manager
          )
          setSalesManagers(managers)
        } catch (err) {
          console.error("Failed to load sales managers:", err)
          toast.error("Failed to load sales managers")
        } finally {
          setLoadingSalesManagers(false)
        }
      }
      void loadSalesManagers()
    }
  }, [open, token, tokenType])

  // Fetch sales members when dialog opens
  React.useEffect(() => {
    if (open && token) {
      const loadSalesMembers = async () => {
        try {
          setLoadingSalesMembers(true)
          const response = await fetchUsers(
            { page: 1, limit: 1000 },
            token,
            tokenType
          )
          // Filter only Sales Members
          const members = (response.users ?? []).filter(
            (user) => user.designation === "Sales Member" && !user.is_manager
          )
          setSalesMembers(members)
        } catch (err) {
          console.error("Failed to load sales members:", err)
          toast.error("Failed to load sales members")
        } finally {
          setLoadingSalesMembers(false)
        }
      }
      void loadSalesMembers()
    }
  }, [open, token, tokenType])

  // Fetch teachers when dialog opens
  React.useEffect(() => {
    if (open && token) {
      const loadTeachers = async () => {
        try {
          setLoadingTeachers(true)
          const response = await fetchTeachers(token, tokenType, { page: 1, limit: 1000 })
          setTeachers(response.data ?? [])
        } catch (err) {
          console.error("Failed to load teachers:", err)
          toast.error("Failed to load teachers")
        } finally {
          setLoadingTeachers(false)
        }
      }
      void loadTeachers()
    }
  }, [open, token, tokenType])

  React.useEffect(() => {
    if (open && initialData && mode === "edit") {
      editForm.reset({
        ...initialData,
        password: "",
      })
    } else if (open && mode === "add") {
      const defaultSalesManagerId = getDefaultSalesManagerId()
      // If current user is Sales Manager, set defaults for Sales Member
      if (isCurrentUserSalesManager) {
        addForm.reset({
          fullName: "",
          email: "",
          username: "",
          phoneNumber: "",
          designation: "Sales Member",
          password: "",
          salesManagerId: defaultSalesManagerId,
          salesMemberId: undefined,
        })
      } else {
        addForm.reset({
          fullName: "",
          email: "",
          username: "",
          phoneNumber: "",
          designation: undefined,
          password: "",
          salesManagerId: defaultSalesManagerId,
          salesMemberId: undefined,
        })
      }
    }
    setShowPassword(false)
  }, [open, initialData, mode, addForm, editForm, getDefaultSalesManagerId, isCurrentUserSalesManager])

  // Watch designation changes to ensure salesManagerId is set for Sales Managers
  const designationValue = addForm.watch("designation")
  
  React.useEffect(() => {
    if (mode === "add" && open && isCurrentUserSalesManager && designationValue === "Sales Member") {
      const defaultSalesManagerId = getDefaultSalesManagerId()
      const currentSalesManagerId = addForm.getValues("salesManagerId")
      if (defaultSalesManagerId && currentSalesManagerId !== defaultSalesManagerId) {
        addForm.setValue("salesManagerId", defaultSalesManagerId, { shouldValidate: true })
      }
    }
  }, [mode, open, isCurrentUserSalesManager, designationValue, getDefaultSalesManagerId, addForm])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add New Member" : "Edit Member"}
          </DialogTitle>
          <DialogDescription>
            {mode === "add"
              ? "Add a new team member to your sales team."
              : "Update member information."}
          </DialogDescription>
        </DialogHeader>
        {mode === "add" ? (
          <Form {...addForm}>
            <form
              onSubmit={addForm.handleSubmit(async (data) => {
                await onSubmit(data)
                addForm.reset()
              })}
              className="space-y-4"
            >
              <FormField
                control={addForm.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Full Name <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Email <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Username <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter username" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="phoneNumber"
                render={({ field }) => {
                  const designation = addForm.watch("designation")
                  const isRequired = designation !== "Sales Member" && designation !== "Teacher"
                  return (
                    <FormItem>
                      <FormLabel>
                        Phone Number {isRequired && <span className="text-destructive">*</span>}
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )
                }}
              />
              {!isCurrentUserSalesManager && (
                <FormField
                  control={addForm.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Designation <span className="text-destructive">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value)
                          // Set default sales manager when designation changes to Sales Member
                          if (value === "Sales Member") {
                            const defaultSalesManagerId = getDefaultSalesManagerId()
                            if (defaultSalesManagerId && !addForm.getValues("salesManagerId")) {
                              addForm.setValue("salesManagerId", defaultSalesManagerId)
                            }
                          } else {
                            // Clear sales manager when designation changes away from Sales Member
                            addForm.setValue("salesManagerId", undefined)
                          }
                          // Clear sales member when designation changes away from Sales Manager
                          if (value !== "Sales Manager") {
                            addForm.setValue("salesMemberId", undefined)
                          }
                          // Clear teacher when designation changes away from Teacher
                          if (value !== "Teacher") {
                            addForm.setValue("teacherId", undefined)
                          }
                        }}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select designation" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Admin">Admin</SelectItem>
                          <SelectItem value="Sales Manager">Sales Manager</SelectItem>
                          <SelectItem value="Sales Member">Sales Member</SelectItem>
                          <SelectItem value="Teacher">Teacher</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {addForm.watch("designation") === "Sales Member" && (
                <FormField
                  control={addForm.control}
                  name="salesManagerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Sales Manager <span className="text-destructive">*</span>
                      </FormLabel>
                      {/* Show prefilled Input only for Sales Managers, show dropdown for Admin and others */}
                      {isCurrentUserSalesManager && !isCurrentUserAdmin && currentSalesManagerDisplayName ? (
                        <FormControl>
                          <Input
                            value={currentSalesManagerDisplayName}
                            disabled
                            readOnly
                            className="bg-muted"
                          />
                        </FormControl>
                      ) : (
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          disabled={loadingSalesManagers}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue 
                                placeholder={loadingSalesManagers ? "Loading..." : "Select sales manager"} 
                              />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="w-full">
                            {salesManagers.length === 0 ? (
                              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                {loadingSalesManagers ? "Loading sales managers..." : "No sales managers found"}
                              </div>
                            ) : (
                              salesManagers.map((manager) => (
                                <SelectItem key={manager.id} value={manager.id}>
                                  {manager.full_name} ({manager.user_name})
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {addForm.watch("designation") === "Sales Manager" && (
                <FormField
                  control={addForm.control}
                  name="salesMemberId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Sales Member
                      </FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value === "__none__" ? undefined : value)
                        }}
                        value={field.value ?? "__none__"}
                        disabled={loadingSalesMembers}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue 
                              placeholder={loadingSalesMembers ? "Loading..." : "Select sales member (optional)"} 
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="w-full">
                          <SelectItem value="__none__">None</SelectItem>
                          {salesMembers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              {loadingSalesMembers ? "Loading sales members..." : "No sales members found"}
                            </div>
                          ) : (
                            salesMembers.map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.full_name} ({member.user_name})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {addForm.watch("designation") === "Teacher" && (
                <FormField
                  control={addForm.control}
                  name="teacherId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Link to Teacher Record
                      </FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value === "__none__" ? undefined : value)
                        }}
                        value={field.value ?? "__none__"}
                        disabled={loadingTeachers}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue 
                              placeholder={loadingTeachers ? "Loading..." : "Select teacher record (optional)"} 
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="w-full">
                          <SelectItem value="__none__">None</SelectItem>
                          {teachers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              {loadingTeachers ? "Loading teachers..." : "No teachers found"}
                            </div>
                          ) : (
                            teachers.map((teacher) => (
                              <SelectItem key={teacher._id} value={teacher._id}>
                                {teacher.teacher_name} ({teacher.teacher_email})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={addForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Password <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter password"
                          {...field}
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <IconEyeOff className="h-4 w-4" />
                          ) : (
                            <IconEye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {errorMessage && (
                <p className="text-sm text-destructive">{errorMessage}</p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="black" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Submit"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit(async (data) => {
                await onSubmit(data)
              })}
              className="space-y-4"
            >
              <FormField
                control={editForm.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Full Name <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Email <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Username <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter username" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="phoneNumber"
                render={({ field }) => {
                  const designation = editForm.watch("designation")
                  const isRequired = designation !== "Sales Member" && designation !== "Teacher"
                  return (
                    <FormItem>
                      <FormLabel>
                        Phone Number {isRequired && <span className="text-destructive">*</span>}
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )
                }}
              />
              <FormField
                control={editForm.control}
                name="designation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Designation <span className="text-destructive">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value)
                        // Set default sales manager when designation changes to Sales Member
                        if (value === "Sales Member") {
                          const defaultSalesManagerId = getDefaultSalesManagerId()
                          if (defaultSalesManagerId && !editForm.getValues("salesManagerId")) {
                            editForm.setValue("salesManagerId", defaultSalesManagerId)
                          }
                        } else {
                          // Clear sales manager when designation changes away from Sales Member
                          editForm.setValue("salesManagerId", undefined)
                        }
                        // Clear sales member when designation changes away from Sales Manager
                        if (value !== "Sales Manager") {
                          editForm.setValue("salesMemberId", undefined)
                        }
                        // Clear teacher when designation changes away from Teacher
                        if (value !== "Teacher") {
                          editForm.setValue("teacherId", undefined)
                        }
                      }}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select designation" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="w-full">
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Sales Manager">Sales Manager</SelectItem>
                        <SelectItem value="Sales Member">Sales Member</SelectItem>
                        <SelectItem value="Teacher">Teacher</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {editForm.watch("designation") === "Sales Member" && (
                <FormField
                  control={editForm.control}
                  name="salesManagerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Sales Manager <span className="text-destructive">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={loadingSalesManagers}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue 
                              placeholder={loadingSalesManagers ? "Loading..." : "Select sales manager"} 
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="w-full">
                          {salesManagers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              {loadingSalesManagers ? "Loading sales managers..." : "No sales managers found"}
                            </div>
                          ) : (
                            salesManagers.map((manager) => (
                              <SelectItem key={manager.id} value={manager.id}>
                                {manager.full_name} ({manager.user_name})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {editForm.watch("designation") === "Sales Manager" && (
                <FormField
                  control={editForm.control}
                  name="salesMemberId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Sales Member
                      </FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value === "__none__" ? undefined : value)
                        }}
                        value={field.value ?? "__none__"}
                        disabled={loadingSalesMembers}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue 
                              placeholder={loadingSalesMembers ? "Loading..." : "Select sales member (optional)"} 
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="w-full">
                          <SelectItem value="__none__">None</SelectItem>
                          {salesMembers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              {loadingSalesMembers ? "Loading sales members..." : "No sales members found"}
                            </div>
                          ) : (
                            salesMembers.map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.full_name} ({member.user_name})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {editForm.watch("designation") === "Teacher" && (
                <FormField
                  control={editForm.control}
                  name="teacherId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Link to Teacher Record
                      </FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value === "__none__" ? undefined : value)
                        }}
                        value={field.value ?? "__none__"}
                        disabled={loadingTeachers}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue 
                              placeholder={loadingTeachers ? "Loading..." : "Select teacher record (optional)"} 
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="w-full">
                          <SelectItem value="__none__">None</SelectItem>
                          {teachers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              {loadingTeachers ? "Loading teachers..." : "No teachers found"}
                            </div>
                          ) : (
                            teachers.map((teacher) => (
                              <SelectItem key={teacher._id} value={teacher._id}>
                                {teacher.teacher_name} ({teacher.teacher_email})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={editForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Password (Leave blank to keep current)
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter new password (optional)"
                          {...field}
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <IconEyeOff className="h-4 w-4" />
                          ) : (
                            <IconEye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {errorMessage && (
                <p className="text-sm text-destructive">{errorMessage}</p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-primary hover:bg-primary/90"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Updating..." : "Update Member"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}