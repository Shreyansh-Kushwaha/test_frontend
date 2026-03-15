"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import {
  IconSearch,
  IconClock,
  IconCheck,
  IconAlertCircle,
  IconArrowRight,
  IconUser,
  IconMail,
  IconMapPin,
  IconSchool,
  IconCalendar,
} from "@tabler/icons-react"

import {
  fetchTasks,
  updateTask,
  deleteTask,
  getLeadById,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type LeadManage,
} from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { PaginationLink } from "@/components/ui/pagination"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"

export function TaskManagement() {
  const router = useRouter()
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [loading, setLoading] = React.useState(true)
  const [page, setPage] = React.useState(1)
  const [limit] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  const [searchText, setSearchText] = React.useState("")
  const [filterStatus, setFilterStatus] = React.useState<TaskStatus | "">("")
  const [filterPriority, setFilterPriority] = React.useState<TaskPriority | "">("")
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [selectedLead, setSelectedLead] = React.useState<LeadManage | null>(null)
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [loadingLeadDetails, setLoadingLeadDetails] = React.useState(false)
  const [users, setUsers] = React.useState<ApiUser[]>([])

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"
  const isAdmin = (Cookies.get("auth_is_admin") ?? "false") === "true"
  const isManager = (Cookies.get("auth_is_manager") ?? "false") === "true"
  const currentUserId = Cookies.get("auth_user_id") ?? ""

  const loadTasks = React.useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      const response = await fetchTasks(
        {
          page,
          limit,
          status: filterStatus || undefined,
          priority: filterPriority || undefined,
        },
        token,
        tokenType
      )

      let filteredTasks = response.data ?? []

      // Client-side search filtering
      if (searchText.trim()) {
        const searchLower = searchText.toLowerCase()
        filteredTasks = filteredTasks.filter(
          (task) =>
            task.student_name.toLowerCase().includes(searchLower) ||
            task.id.toLowerCase().includes(searchLower) ||
            task.lead_id.toLowerCase().includes(searchLower) ||
            (task.comment && task.comment.toLowerCase().includes(searchLower))
        )
      }

      setTasks(filteredTasks)
      setTotalPages(response.pagination?.total_pages ?? 1)
      setHasNext(response.pagination?.has_next ?? false)
      setHasPrev(response.pagination?.has_prev ?? false)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load tasks"
      toast.error(message)
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, filterStatus, filterPriority, searchText])

  React.useEffect(() => {
    void loadTasks()
  }, [loadTasks])

  // Fetch users for assigned_to mapping
  React.useEffect(() => {
    if (token) {
      const loadUsers = async () => {
        try {
          const response = await fetchUsers(
            { page: 1, limit: 1000 },
            token,
            tokenType
          )
          setUsers(response.users ?? [])
        } catch (err) {
          console.error("Failed to load users:", err)
        }
      }
      void loadUsers()
    }
  }, [token, tokenType])

  // Helper function to get assigned user name
  const getAssignedUserName = React.useCallback((assignedToId: string | null | undefined) => {
    if (!assignedToId) return "Unassigned"
    
    // For Sales Members, show "Assigned to me" if it's their own task
    if (!isAdmin && !isManager && assignedToId === currentUserId) {
      return "Assigned to me"
    }
    
    // For Admins and Sales Managers, show the actual user name
    const user = users.find((u) => u.id === assignedToId)
    return user ? `${user.full_name} (${user.user_name})` : "Me"
  }, [users, isAdmin, isManager, currentUserId])

  // Calculate statistics
  const stats = React.useMemo(() => {
    const allTasks = tasks
    return {
      total: allTasks.length,
      pending: allTasks.filter((t) => t.status === "pending").length,
      inProgress: allTasks.filter((t) => t.status === "in_progress").length,
      completed: allTasks.filter((t) => t.status === "completed").length,
      overdue: allTasks.filter((t) => {
        if (t.status === "completed" || t.status === "cancelled") return false
        const dueDate = new Date(t.due_date)
        return dueDate < new Date()
      }).length,
    }
  }, [tasks])

  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    if (!token) {
      toast.error("Authentication token missing")
      return
    }

    try {
      await updateTask(task.id, { status: newStatus }, token, tokenType)
      toast.success("Task status updated")
      void loadTasks()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update task status"
      toast.error(message)
    }
  }

  const handleDeleteClick = (task: Task) => {
    setTaskToDelete(task)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!taskToDelete || !token) return

    setIsDeleting(true)
    try {
      await deleteTask(taskToDelete.id, token, tokenType)
      toast.success("Task deleted successfully")
      setIsDeleteDialogOpen(false)
      setTaskToDelete(null)
      void loadTasks()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete task"
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
      case "medium":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400"
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
    }
  }

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case "pending":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
      case "in_progress":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy")
    } catch {
      return dateString
    }
  }

  const formatTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "HH:mm")
    } catch {
      return ""
    }
  }

  const isOverdue = (task: Task) => {
    if (task.status === "completed" || task.status === "cancelled") return false
    const dueDate = new Date(task.due_date)
    return dueDate < new Date()
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold">Task Management</h1>
        <p className="text-muted-foreground">Manage your assigned tasks and follow-ups</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <Card className="bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <IconClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-100 to-transparent dark:from-yellow-900/20 dark:to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <IconClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <IconArrowRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inProgress}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-100 to-transparent dark:from-green-900/20 dark:to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <IconCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-100 to-transparent dark:from-red-900/20 dark:to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <IconAlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.overdue}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Select 
            value={filterStatus || "__all__"} 
            onValueChange={(value) => setFilterStatus(value === "__all__" ? "" : (value as TaskStatus))}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select 
            value={filterPriority || "__all__"} 
            onValueChange={(value) => setFilterPriority(value === "__all__" ? "" : (value as TaskPriority))}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Priority</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Task List */}
      <Card>
        <CardHeader>
          <CardTitle>Task List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No tasks found</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task ID</TableHead>
                    <TableHead>Lead ID</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Due Time</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Comment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task) => {
                    const overdue = isOverdue(task)
                    return (
                      <TableRow key={task.id}>
                        <TableCell className="font-mono text-sm">{task.id.slice(-6).toUpperCase()}</TableCell>
                        <TableCell className="font-mono text-sm">{task.lead_id.slice(-6).toUpperCase()}</TableCell>
                        <TableCell className="font-medium">{task.student_name}</TableCell>
                        <TableCell>
                          <span className={overdue ? "text-red-600 font-semibold" : ""}>
                            {formatDate(task.due_date)}
                            {overdue && " (Overdue)"}
                          </span>
                        </TableCell>
                        <TableCell>{formatTime(task.due_date)}</TableCell>
                        <TableCell>
                          <Badge className={getPriorityColor(task.priority)}>
                            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {(isAdmin || isManager) ? (
                            <Select
                              value={task.status}
                              onValueChange={(value) => handleStatusChange(task, value as TaskStatus)}
                            >
                              <SelectTrigger className="w-[140px] border-0 p-0 h-auto">
                                <Badge className={getStatusColor(task.status)}>
                                  {task.status === "in_progress"
                                    ? "In Progress"
                                    : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                                </Badge>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge className={getStatusColor(task.status)}>
                              {task.status === "in_progress"
                                ? "In Progress"
                                : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {getAssignedUserName(task.assigned_to)}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {task.comment || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                setIsModalOpen(true)
                                setSelectedLead(null)
                                setLoadingLeadDetails(true)
                                
                                try {
                                  const response = await getLeadById(task.lead_id, token, tokenType)
                                  setSelectedLead(response.data)
                                } catch (err) {
                                  const message = err instanceof Error ? err.message : "Failed to load lead details."
                                  toast.error(message)
                                  setIsModalOpen(false)
                                } finally {
                                  setLoadingLeadDetails(false)
                                }
                              }}
                              disabled={loadingLeadDetails}
                            >
                              <IconUser className="h-4 w-4 mr-1" />
                              View Lead
                            </Button>
                            {(isAdmin || isManager) && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDeleteClick(task)}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {!loading && tasks.length > 0 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      aria-disabled={!hasPrev}
                      onClick={(e) => {
                        e.preventDefault()
                        if (hasPrev) setPage((p) => Math.max(1, p - 1))
                      }}
                      className={!hasPrev ? "pointer-events-none opacity-50" : undefined}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationLink href="#" onClick={(e) => e.preventDefault()}>
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      aria-disabled={!hasNext}
                      onClick={(e) => {
                        e.preventDefault()
                        if (hasNext) setPage((p) => Math.min(totalPages, p + 1))
                      }}
                      className={!hasNext ? "pointer-events-none opacity-50" : undefined}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lead Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Student Details</DialogTitle>
            <DialogDescription>
              Complete information about the student lead
            </DialogDescription>
          </DialogHeader>
          
          {loadingLeadDetails ? (
            <div className="space-y-4 py-4">
              {/* Skeleton Loading */}
              <div className="space-y-3">
                <Skeleton className="h-6 w-48" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-40" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
              </div>
            </div>
          ) : selectedLead ? (
            <div className="space-y-4 py-4">
              {/* Basic Information */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconUser className="size-5" />
                  <span>Basic Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Lead ID</div>
                    <div className="font-medium">{selectedLead.leadId || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Student Name</div>
                    <div className="font-medium">{selectedLead.student_name || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Parent Name</div>
                    <div className="font-medium">{selectedLead.parent_name || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Grade</div>
                    <div className="font-medium">{selectedLead.grade || "N/A"}</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Contact Information */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconMail className="size-5" />
                  <span>Contact Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Email</div>
                    <div className="font-medium">{selectedLead.email || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Phone</div>
                    <div className="font-medium">{selectedLead.phone || "N/A"}</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Location */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconMapPin className="size-5" />
                  <span>Location</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Country</div>
                    <div className="font-medium">{selectedLead.country || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">City</div>
                    <div className="font-medium">{(selectedLead as any)?.city || "N/A"}</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Academic Information */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconSchool className="size-5" />
                  <span>Academic Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">School</div>
                    <div className="font-medium">{(selectedLead as any)?.school || "N/A"}</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Demo & Trial Information */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconCalendar className="size-5" />
                  <span>Demo & Trial Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Booked</div>
                    <div className="font-medium flex items-center gap-2">
                      {selectedLead.crm_stage === "Demo Booked" ? (
                        <>
                          <span>Yes</span>
                          <IconCheck className="size-4 text-green-600" />
                        </>
                      ) : (
                        <span>No</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Demo Date</div>
                    <div className="font-medium">{(selectedLead as any)?.demo_date || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Trials Booked</div>
                    <div className="font-medium">{selectedLead.trial_booked ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Trials Completed</div>
                    <div className="font-medium">{selectedLead.trial_done ? 1 : 0}</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Status Information */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <IconUser className="size-5" />
                  <span>Status Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-7">
                  <div>
                    <div className="text-sm text-muted-foreground">Current Stage</div>
                    <div className="font-medium">
                      <Badge variant="secondary">{selectedLead.crm_stage || "N/A"}</Badge>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Last Call Date</div>
                    <div className="font-medium">
                      {selectedLead.last_call
                        ? new Date(selectedLead.last_call).toLocaleDateString()
                        : "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Enrollments</div>
                    <div className="font-medium">{selectedLead.enrollments ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Disposition</div>
                    <div className="font-medium">{selectedLead.disposition || "None"}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center text-muted-foreground">
              No student details available.
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the task.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

