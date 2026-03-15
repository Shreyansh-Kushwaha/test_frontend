"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { IconPlus, IconSearch } from "@tabler/icons-react"
import { toast } from "react-hot-toast"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import { MemberStats } from "./MemberStats"
import { MembersTable } from "./MembersTable"
import { MemberFormDialog } from "./MemberFormDialog"
import { DeleteMemberDialog } from "./DeleteMemberDialog"
import type {
  Member,
  MemberDesignation,
  AddMemberFormValues,
  EditMemberFormValues,
} from "./types"
import {
  createUser,
  deleteUser,
  fetchUsers,
  updateUser,
  type ApiUser,
  type RoleFilter,
} from "@/services/userService"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type PaginationState = {
  count: number
  has_next: boolean
  has_prev: boolean
  limit: number
  page: number
  total: number
  total_pages: number
} | null

// We need a basic type for the files we fetch from the API
type ApiFile = {
  id: string
  name: string
  assigned_to: string[]
}

function mapDesignationToRoles(designation: MemberDesignation) {
  if (designation === "Admin") {
    return { is_admin: true, is_manager: true, is_teacher: false }
  }

  if (designation === "Sales Manager") {
    return { is_admin: false, is_manager: true, is_teacher: false }
  }

  if (designation === "Teacher") {
    return { is_admin: false, is_manager: false, is_teacher: true }
  }

  return { is_admin: false, is_manager: false, is_teacher: false }
}

function resolveDesignation(user: ApiUser): MemberDesignation {
  if (user.designation && ["Admin", "Sales Manager", "Sales Member", "Teacher"].includes(user.designation)) {
    return user.designation as MemberDesignation
  }

  if (user.is_admin) return "Admin"
  if (user.is_manager) return "Sales Manager"
  if (user.is_teacher) return "Teacher"
  return "Sales Member"
}

// Updated mapping function to accept assigned resources dynamically
function mapApiUserToMember(user: ApiUser, assignedResources: string[] = []): Member {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    username: user.user_name,
    phoneNumber: user.phone_number ?? "",
    designation: resolveDesignation(user),
    isAdmin: user.is_admin,
    isManager: user.is_manager,
    isTeacher: user.is_teacher ?? false,
    salesManagerId: user.sales_manager_id ?? undefined,
    salesMemberId: user.sales_member_id ?? undefined,
    teacherId: user.teacher_id ?? undefined,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    assignedResources: assignedResources, // Injected dynamically now
  }
}

export function MemberManagement() {
  const router = useRouter()
  const [members, setMembers] = React.useState<Member[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("")
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingMember, setEditingMember] = React.useState<Member | null>(null)
  const [memberToDelete, setMemberToDelete] = React.useState<Member | null>(null)
  const [currentPage, setCurrentPage] = React.useState(1)
  const [itemsPerPage, setItemsPerPage] = React.useState(10)
  const [pagination, setPagination] = React.useState<PaginationState>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [addError, setAddError] = React.useState<string | null>(null)
  const [editError, setEditError] = React.useState<string | null>(null)
  const [deleteError, setDeleteError] = React.useState<string | null>(null)
  const [isSavingMember, setIsSavingMember] = React.useState(false)
  const [isUpdatingMember, setIsUpdatingMember] = React.useState(false)
  const [isDeletingMember, setIsDeletingMember] = React.useState(false)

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

  const resolveErrorMessage = React.useCallback(
    (error: unknown, fallback: string) => {
      const message = error instanceof Error ? error.message : fallback
      if (handleTokenExpiry(message)) {
        return { message, handled: true }
      }
      toast.error(message)
      return { message, handled: false }
    },
    [handleTokenExpiry]
  )

  React.useEffect(() => {
    if (!isAddDialogOpen) {
      setAddError(null)
    }
  }, [isAddDialogOpen])

  React.useEffect(() => {
    if (!isEditDialogOpen) {
      setEditError(null)
    }
  }, [isEditDialogOpen])

  React.useEffect(() => {
    if (!isDeleteDialogOpen) {
      setDeleteError(null)
    }
  }, [isDeleteDialogOpen])

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 400)

    return () => window.clearTimeout(handle)
  }, [searchQuery])

  // THE FIX: Fetch directly from the Flask backend to bypass Next.js proxy issues.
  // Note the trailing slash in the URL (/api/files/) which stops the 308 redirect error.
  const fetchAssignedFilesMap = async (token: string, tokenType: string) => {
    try {
      const fetchUrl = "https://presales-crm-backend.supersheldon.com/api/files/?limit=1000&page=1"

      const response = await fetch(fetchUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `${tokenType} ${token}`.trim(),
        },
        cache: "no-store",
      })

      if (!response.ok) {
        console.error("Files API returned:", response.status, response.statusText)
        return {}
      }

      const data = await response.json()
      const files: ApiFile[] = data.files || []

      // Create a map of userId -> array of file names
      const assignmentsMap: Record<string, string[]> = {}

      files.forEach((file) => {
        if (file.assigned_to && Array.isArray(file.assigned_to)) {
          file.assigned_to.forEach((userId) => {
            if (!assignmentsMap[userId]) {
              assignmentsMap[userId] = []
            }
            assignmentsMap[userId].push(file.name)
          })
        }
      })

      return assignmentsMap
    } catch (error) {
      console.error("Failed to fetch file assignments:", error)
      return {}
    }
  }

  const fetchMembers = React.useCallback(
    async ({ page, search, role }: { page: number; search: string; role: RoleFilter }) => {
      const token = Cookies.get("auth_token")
      const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

      if (!token) {
        const message = "Authentication token missing. Please log in again."
        setError(message)
        toast.error(message)
        setMembers([])
        setPagination(null)
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        // Fetch users and files concurrently, explicitly passing the token to both
        const [usersResponse, fileAssignmentsMap] = await Promise.all([
          fetchUsers(
            {
              page,
              limit: itemsPerPage,
              search: search.trim(),
              role,
            },
            token,
            tokenType
          ),
          fetchAssignedFilesMap(token, tokenType)
        ])

        // Map users and inject the file assignments based on the user's ID
        const mappedMembers = usersResponse.users.map((user) => {
          const userFiles = fileAssignmentsMap[user.id] || []
          return mapApiUserToMember(user, userFiles)
        })

        setMembers(mappedMembers)
        setPagination(usersResponse.pagination)
        setItemsPerPage(usersResponse.pagination?.limit ?? itemsPerPage)
        setCurrentPage(usersResponse.pagination?.page ?? page)
      } catch (err) {
        const { message } = resolveErrorMessage(
          err,
          "Unable to load members."
        )
        setError(message)
        setMembers([])
        setPagination(null)
      } finally {
        setIsLoading(false)
      }
    },
    [itemsPerPage, resolveErrorMessage]
  )

  React.useEffect(() => {
    fetchMembers({ page: currentPage, search: debouncedSearch, role: roleFilter })
  }, [currentPage, debouncedSearch, roleFilter, fetchMembers])

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value)
    setCurrentPage(1)
  }

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setDebouncedSearch(searchQuery.trim())
    setCurrentPage(1)
  }

  const handleRoleFilterChange = (value: string) => {
    // "all" is a UI placeholder, convert to empty string for the API
    setRoleFilter(value === "all" ? "" : value as RoleFilter)
    setCurrentPage(1)
  }

  const handleAddMember = async (data: AddMemberFormValues) => {
    const token = Cookies.get("auth_token")
    const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

    if (!token) {
      const message = "Authentication token missing. Please log in again."
      setAddError(message)
      toast.error(message)
      return
    }

    setAddError(null)
    setIsSavingMember(true)

    try {
      // Check if current user is a Sales Manager (but NOT Admin)
      const isCurrentUserAdmin = (Cookies.get("auth_is_admin") ?? "false") === "true"
      const isCurrentUserSalesManager = (Cookies.get("auth_is_manager") ?? "false") === "true" && !isCurrentUserAdmin
      const currentUserId = Cookies.get("auth_user_id") ?? ""

      let designation = data.designation
      let salesManagerId = data.salesManagerId

      // If current user is Sales Manager (not Admin), force Sales Member designation
      if (isCurrentUserSalesManager) {
        designation = "Sales Member"
        salesManagerId = currentUserId
      }

      const roles = mapDesignationToRoles(designation)
      const payload: Record<string, unknown> = {
        full_name: data.fullName,
        user_name: data.username,
        email: data.email,
        password: data.password,
        phone_number: data.phoneNumber,
        designation: designation,
        ...roles,
      }

      // Add sales_manager_id if designation is Sales Member
      if (designation === "Sales Member" && salesManagerId) {
        payload.sales_manager_id = salesManagerId
      }

      // Add sales_member_id if designation is Sales Manager
      if (designation === "Sales Manager" && data.salesMemberId) {
        payload.sales_member_id = data.salesMemberId
      }

      // Add teacher_id if designation is Teacher
      if (designation === "Teacher" && data.teacherId) {
        payload.teacher_id = data.teacherId
      }

      await createUser(payload as Parameters<typeof createUser>[0], token, tokenType)

      setIsAddDialogOpen(false)
      toast.success("Member created successfully.")
      await fetchMembers({ page: currentPage, search: searchQuery, role: roleFilter })
    } catch (err) {
    const { message } = resolveErrorMessage(
      err,
      "Unable to create member."
    )
    setAddError(message)
    } finally {
      setIsSavingMember(false)
    }
  }

  const handleEditClick = (member: Member) => {
    setEditingMember(member)
    setEditError(null)
    setIsEditDialogOpen(true)
  }

  const handleUpdateMember = async (data: EditMemberFormValues) => {
    if (!editingMember) return

    const token = Cookies.get("auth_token")
    const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

    if (!token) {
      const message = "Authentication token missing. Please log in again."
      setEditError(message)
      toast.error(message)
      return
    }

    setEditError(null)
    setIsUpdatingMember(true)

    try {
      const roles = mapDesignationToRoles(data.designation)
      const payload: Record<string, unknown> = {
        full_name: data.fullName,
        user_name: data.username,
        email: data.email,
        phone_number: data.phoneNumber,
        designation: data.designation,
        ...roles,
      }

      if (data.password && data.password.trim().length > 0) {
        payload.password = data.password.trim()
      }

      // Add or update sales_manager_id if designation is Sales Member
      if (data.designation === "Sales Member" && data.salesManagerId) {
        payload.sales_manager_id = data.salesManagerId
      } else if (data.designation !== "Sales Member") {
        // Remove sales_manager_id if designation is not Sales Member
        payload.sales_manager_id = null
      }

      // Add or update sales_member_id if designation is Sales Manager
      if (data.designation === "Sales Manager" && data.salesMemberId) {
        payload.sales_member_id = data.salesMemberId
      } else if (data.designation !== "Sales Manager") {
        // Remove sales_member_id if designation is not Sales Manager
        payload.sales_member_id = null
      }

      // Add or update teacher_id if designation is Teacher
      if (data.designation === "Teacher" && data.teacherId) {
        payload.teacher_id = data.teacherId
      } else if (data.designation !== "Teacher") {
        // Remove teacher_id if designation is not Teacher
        payload.teacher_id = null
      }

      await updateUser(editingMember.id, payload, token, tokenType)

      setIsEditDialogOpen(false)
      setEditingMember(null)
      toast.success("Member updated successfully.")
      await fetchMembers({ page: currentPage, search: searchQuery, role: roleFilter })
    } catch (err) {
    const { message } = resolveErrorMessage(
      err,
      "Unable to update member."
    )
    setEditError(message)
    } finally {
      setIsUpdatingMember(false)
    }
  }

  const handleDeleteClick = (member: Member) => {
    setMemberToDelete(member)
    setDeleteError(null)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return

    const token = Cookies.get("auth_token")
    const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

    if (!token) {
      const message = "Authentication token missing. Please log in again."
      setDeleteError(message)
      toast.error(message)
      return
    }

    setDeleteError(null)
    setIsDeletingMember(true)

    try {
      await deleteUser(memberToDelete.id, token, tokenType)

      const shouldGoToPreviousPage =
        (pagination?.has_prev ?? false) &&
        members.length === 1 &&
        currentPage > 1

      if (shouldGoToPreviousPage) {
        setCurrentPage(currentPage - 1)
      } else {
        await fetchMembers({ page: currentPage, search: searchQuery, role: roleFilter })
      }

      setIsDeleteDialogOpen(false)
      setMemberToDelete(null)
      toast.success("Member deleted successfully.")
    } catch (err) {
    const { message } = resolveErrorMessage(
      err,
      "Unable to delete member."
    )
    setDeleteError(message)
    } finally {
      setIsDeletingMember(false)
    }
  }

  const totalMembers = pagination?.total ?? members.length
  const activeMembers = pagination?.count ?? members.length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Member Management</h1>
        <p className="text-muted-foreground mt-2">
          Manage your sales team members.
        </p>
      </div>

      <MemberStats totalMembers={totalMembers} activeMembers={activeMembers} />

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex flex-1 w-full gap-3 items-center">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1"
          >
            <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="pl-9"
              type="search"
              autoComplete="off"
            />
            <button type="submit" className="hidden" aria-hidden="true" />
          </form>
          <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#111" }} />
                  Admin
                </div>
              </SelectItem>
              <SelectItem value="sales_manager">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#6A1B9A" }} />
                  Sales Manager
                </div>
              </SelectItem>
              <SelectItem value="sales_member">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#FF6200" }} />
                  Sales Member
                </div>
              </SelectItem>
              <SelectItem value="teacher">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#43A047" }} />
                  Teacher
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="black">
              <IconPlus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </DialogTrigger>
        </Dialog>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <MembersTable
        members={members}
        currentPage={pagination?.page ?? currentPage}
        itemsPerPage={pagination?.limit ?? itemsPerPage}
        totalMembers={totalMembers}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        onPageChange={setCurrentPage}
        isLoading={isLoading}
      />

      <MemberFormDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        mode="add"
        onSubmit={handleAddMember}
        isSubmitting={isSavingMember}
        errorMessage={addError}
      />

      <MemberFormDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        mode="edit"
        initialData={
          editingMember
            ? {
                id: editingMember.id,
                fullName: editingMember.fullName,
                email: editingMember.email,
                username: editingMember.username,
                phoneNumber: editingMember.phoneNumber,
                designation: editingMember.designation,
                password: "",
                salesManagerId: editingMember.salesManagerId ?? undefined,
                salesMemberId: editingMember.salesMemberId ?? undefined,
                teacherId: editingMember.teacherId ?? undefined,
              }
            : undefined
        }
        onSubmit={handleUpdateMember}
        isSubmitting={isUpdatingMember}
        errorMessage={editError}
      />

      <DeleteMemberDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        member={memberToDelete}
        onConfirm={handleConfirmDelete}
        isLoading={isDeletingMember}
        errorMessage={deleteError}
      />
    </div>
  )
}