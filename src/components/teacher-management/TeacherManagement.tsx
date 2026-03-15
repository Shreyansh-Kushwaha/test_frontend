"use client"
import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import {
  IconSearch,
  IconPlus,
  IconFilter,
  IconUsers,
  IconUserCheck,
  IconUserX,
  IconUserOff,
  IconUserMinus,
  IconEye,
  IconEdit,
  IconTrash,
  IconRefresh,
  IconLink,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fetchTeachers,
  createTeacher,
  deleteTeacher,
  type Teacher,
  type CreateTeacherPayload,
} from "@/services/teacherService"
import { AddTeacherDialog } from "./AddTeacherDialog"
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function TeacherManagement() {
  const [loading, setLoading] = React.useState(true)
  const [teachers, setTeachers] = React.useState<Teacher[]>([])
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [totalTeachers, setTotalTeachers] = React.useState(0)
  const [hasNext, setHasNext] = React.useState(false)
  const [hasPrev, setHasPrev] = React.useState(false)
  const [searchText, setSearchText] = React.useState("")
  const [filterStatus, setFilterStatus] = React.useState("")
  const [filterSubject, setFilterSubject] = React.useState("")
  const [filterGender, setFilterGender] = React.useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false)
  const [editingTeacherId, setEditingTeacherId] = React.useState<string | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [teacherToDelete, setTeacherToDelete] = React.useState<Teacher | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [allSubjects, setAllSubjects] = React.useState<string[]>([])
  const [isSendFormOpen, setIsSendFormOpen] = React.useState(false)
  const [stats, setStats] = React.useState({
    total_teachers: 0,
    status: {
      Active: 0,
      Dropped: 0,
      "Resigned/Left": 0,
      Paused: 0,
    },
  })

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  const [teacherFormLink, setTeacherFormLink] = React.useState("/teacher-form")
  React.useEffect(() => {
    setTeacherFormLink(`${window.location.origin}/teacher-form`)
  }, [])

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetchTeachers(token, tokenType, {
        page,
        limit,
        search: searchText || undefined,
        status: filterStatus || undefined,
        subject: filterSubject || undefined,
        gender: filterGender || undefined,
      })

      setTeachers(response.data ?? [])

      // Extract unique subjects from all teachers data
      if (response.data) {
        const subjectsSet = new Set<string>()
        response.data.forEach((teacher) => {
          teacher.subjects?.forEach((subject) => {
            subjectsSet.add(subject)
          })
        })
        const uniqueSubjects = Array.from(subjectsSet).sort()
        setAllSubjects((prev) => {
          const combined = new Set([...prev, ...uniqueSubjects])
          return Array.from(combined).sort()
        })
      }

      if (response.statistics) {
        setStats(response.statistics)
      }

      const p = response.pagination
      if (p) {
        setTotalPages(p.total_pages || 1)
        setTotalTeachers(p.total || 0)
        setHasNext(!!p.has_next)
        setHasPrev(!!p.has_prev)
        setLimit(p.limit || limit)
        setPage(p.page || page)
      } else {
        setTotalPages(1)
        setTotalTeachers(response.data?.length || 0)
        setHasNext(false)
        setHasPrev(false)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load teachers."
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [token, tokenType, page, limit, searchText, filterStatus, filterSubject, filterGender])

  // Fetch all subjects on initial load
  React.useEffect(() => {
    const fetchAllSubjects = async () => {
      try {
        const response = await fetchTeachers(token, tokenType, {
          page: 1,
          limit: 1000, // Fetch a large number to get all subjects
        })

        if (response.data) {
          const subjectsSet = new Set<string>()
          response.data.forEach((teacher) => {
            teacher.subjects?.forEach((subject) => {
              subjectsSet.add(subject)
            })
          })
          const uniqueSubjects = Array.from(subjectsSet).sort()
          setAllSubjects(uniqueSubjects)
        }
      } catch (err) {
        // Silently fail - subjects will be populated as data loads
        console.error("Failed to fetch all subjects:", err)
      }
    }

    if (token) {
      void fetchAllSubjects()
    }
  }, [token, tokenType])

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  React.useEffect(() => {
    setPage(1)
  }, [limit])

  const handleAddSuccess = () => {
    setIsAddDialogOpen(false)
    setEditingTeacherId(null)
    void loadData()
  }

  const handleEditClick = (teacher: Teacher) => {
    setEditingTeacherId(teacher._id)
    setIsAddDialogOpen(true)
  }

  const handleDeleteClick = (teacher: Teacher) => {
    setTeacherToDelete(teacher)
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!teacherToDelete) return

    try {
      setIsDeleting(true)
      await deleteTeacher(teacherToDelete._id, token, tokenType)
      toast.success("Teacher deleted successfully!")
      setIsDeleteDialogOpen(false)
      setTeacherToDelete(null)
      void loadData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete teacher."
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const getStatusBadgeVariant = (status: Teacher["status"]) => {
    switch (status) {
      case "Active":
        return "default"
      case "Paused":
        return "secondary"
      case "Dropped":
        return "destructive"
      case "Resigned/ Left":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getStatusBadgeClassName = (status: Teacher["status"]) => {
    switch (status) {
      case "Active":
        return "bg-green-500 text-white border-green-600"
      case "Paused":
        return "bg-orange-500 text-white border-orange-600"
      case "Dropped":
        return "bg-red-500 text-white border-red-600"
      case "Resigned/ Left":
        return "bg-gray-500 text-white border-gray-600"
      default:
        return ""
    }
  }

  const getSubjectBadgeColor = (subject: string, index: number) => {
    const colors = [
      "bg-yellow-500 text-white border-yellow-600",
      "bg-orange-500 text-white border-orange-600",
      "bg-pink-500 text-white border-pink-600",
      "bg-purple-500 text-white border-purple-600",
      "bg-blue-500 text-white border-blue-600",
      "bg-indigo-500 text-white border-indigo-600",
      "bg-teal-500 text-white border-teal-600",
      "bg-cyan-500 text-white border-cyan-600",
      "bg-emerald-500 text-white border-emerald-600",
      "bg-violet-500 text-white border-violet-600",
      "bg-lime-500 text-white border-lime-600",
      "bg-amber-500 text-white border-amber-600",
      "bg-rose-500 text-white border-rose-600",
      "bg-fuchsia-500 text-white border-fuchsia-600",
      "bg-sky-500 text-white border-sky-600",
      "bg-slate-500 text-white border-slate-600",
      "bg-stone-500 text-white border-stone-600",
      "bg-zinc-500 text-white border-zinc-600",
    ]

    // Use subject name hash for consistent color per subject
    let hash = 0
    for (let i = 0; i < subject.length; i++) {
      hash = subject.charCodeAt(i) + ((hash << 5) - hash)
    }
    const colorIndex = Math.abs(hash) % colors.length
    return colors[colorIndex]
  }

  const pages = React.useMemo(() => {
    const pages: (number | "ellipsis")[] = []
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
      return pages
    }
    if (page <= 3) {
      pages.push(1, 2, 3, "ellipsis", totalPages)
      return pages
    }
    if (page >= totalPages - 2) {
      pages.push(1, "ellipsis", totalPages - 2, totalPages - 1, totalPages)
      return pages
    }
    pages.push(1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages)
    return pages
  }, [page, totalPages])

  return (
    <div>
      {/* Header: Title + Search + View + Add Button */}
      <div className="mb-4 flex flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Teacher Management</h1>
          <p className="text-muted-foreground mt-2">Manage and track your teachers here.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(e) => {
                setPage(1)
                setSearchText(e.target.value)
              }}
              placeholder="Search name, email, phone..."
              className="pl-8 w-64"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={String(limit)}
              onValueChange={(value) => {
                setLimit(Number(value))
                setPage(1)
              }}
            >
              <SelectTrigger id="limit-select" className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                <SelectItem value="150">150</SelectItem>
                <SelectItem value="200">200</SelectItem>
                <SelectItem value="250">250</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="bg-black text-white"
          >
            <IconPlus className="mr-2 size-4" />
            Add Teacher
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsSendFormOpen(true)}
          >
            <IconLink className="mr-2 size-4" />
            Send Form
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
            <IconUsers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_teachers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <IconUserCheck className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.status.Active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paused</CardTitle>
            <IconUserX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.status.Paused}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Dropped</CardTitle>
            <IconUserOff className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.status.Dropped}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resigned/ Left</CardTitle>
            <IconUserMinus className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.status["Resigned/Left"]}</div>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar: Filters */}
      <div className="mb-3 flex w-full items-center gap-2">
        <div className="relative w-full">
          <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchText}
            onChange={(e) => {
              setPage(1)
              setSearchText(e.target.value)
            }}
            placeholder="Search name, email, phone..."
            className="h-9 w-full pl-9 pr-3"
          />
        </div>

        <div>
          {(() => {
            const STATUS_ALL = "ALL_STATUS"
            const selectedStatus = (filterStatus || STATUS_ALL) as string
            return (
              <Select
                value={selectedStatus}
                onValueChange={(v) => {
                  setPage(1)
                  if (v === STATUS_ALL) {
                    setFilterStatus("")
                  } else {
                    setFilterStatus(v)
                  }
                }}
              >
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={STATUS_ALL}>All Status</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Paused">Paused</SelectItem>
                  <SelectItem value="Dropped">Dropped</SelectItem>
                  <SelectItem value="Resigned/ Left">Resigned/ Left</SelectItem>
                </SelectContent>
              </Select>
            )
          })()}
        </div>

        <div>
          {(() => {
            const SUBJECT_ALL = "ALL_SUBJECT"
            const selectedSubject = (filterSubject || SUBJECT_ALL) as string
            return (
              <Select
                value={selectedSubject}
                onValueChange={(v) => {
                  setPage(1)
                  if (v === SUBJECT_ALL) {
                    setFilterSubject("")
                  } else {
                    setFilterSubject(v)
                  }
                }}
              >
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SUBJECT_ALL}>All Subjects</SelectItem>
                  {allSubjects.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })()}
        </div>

        <div>
          {(() => {
            const GENDER_ALL = "ALL_GENDER"
            const selectedGender = (filterGender || GENDER_ALL) as string
            return (
              <Select
                value={selectedGender}
                onValueChange={(v) => {
                  setPage(1)
                  if (v === GENDER_ALL) {
                    setFilterGender("")
                  } else {
                    setFilterGender(v)
                  }
                }}
              >
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={GENDER_ALL}>All Gender</SelectItem>
                  <SelectItem value="M">Male</SelectItem>
                  <SelectItem value="F">Female</SelectItem>
                  <SelectItem value="O">Other</SelectItem>
                </SelectContent>
              </Select>
            )
          })()}
        </div>

        <Button
          variant="outline"
          onClick={() => {
            setPage(1)
            setSearchText((s) => s.trim())
          }}
        >
          <IconFilter className="mr-2" /> Apply
        </Button>
        {/* Refresh Button */}
        <Button
          variant="outline"
          onClick={() => {
            void loadData()
          }}
        >
          <IconRefresh className="mr-2" /> 
          <span className="hidden md:block">Refresh</span>
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            setSearchText("")
            setFilterStatus("")
            setFilterSubject("")
            setFilterGender("")
            setPage(1)
          }}
        >
          Reset
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-black/80 text-white">
              <TableHead className="text-white text-md">Sr.No</TableHead>
              {/* Added Teacher ID Column Header */}
              <TableHead className="text-white text-md">Teacher ID</TableHead>
              <TableHead className="text-white text-md">Teacher Name</TableHead>
              <TableHead className="text-white text-md">Email</TableHead>
              <TableHead className="text-white text-md">Contact Number</TableHead>
              <TableHead className="text-white text-md w-[150px] min-w-[150px]">Subject</TableHead>
              <TableHead className="text-white text-md min-w-[200px]">Grades</TableHead>
              <TableHead className="text-white text-md">Status</TableHead>
              <TableHead className="text-white text-md">Gender</TableHead>
              <TableHead className="text-white text-md">Joined On</TableHead>
              <TableHead className="text-white text-md">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`s-${i}`}>
                  {/* Updated Skeleton length to 11 to account for the new Teacher ID column */}
                  {Array.from({ length: 11 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : teachers.length === 0 ? (
              <TableRow>
                {/* Updated colSpan to 11 */}
                <TableCell colSpan={11} className="h-24 text-center text-muted-foreground">
                  No teachers found.
                </TableCell>
              </TableRow>
            ) : (
              teachers.map((teacher, index) => {
                // Generate mappings before rendering cells to keep logic clean
                const map = new Map<string, Set<string>>()
                ;(teacher.subjects ?? []).forEach((subject, idx) => {
                  const grade = teacher.grades?.[idx]
                  if (!map.has(subject)) map.set(subject, new Set())
                  if (grade) map.get(subject)?.add(grade)
                })
                const entries = Array.from(map.entries())

                return (
                  <TableRow key={teacher._id}>
                    <TableCell className="text-sm">
                      {(page - 1) * limit + index + 1}
                    </TableCell>
                    {/* Added Teacher ID Cell */}
                    <TableCell className="text-sm font-medium">
                      {teacher.teacher_id || "-"}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{teacher.teacher_name}</TableCell>
                    <TableCell className="text-sm">{teacher.teacher_email}</TableCell>
                    <TableCell className="text-sm">
                      {teacher.country_code} {teacher.teacher_contact_number}
                    </TableCell>

                    {/* Fused Subject and Grades Columns - colSpan={2} ensures perfect row height sync */}
                    <TableCell colSpan={2} className="p-0 align-top">
                      <div className="flex flex-col w-full h-full">
                        {entries.length === 0 ? (
                          <div className="grid grid-cols-[150px_1fr] w-full p-3">
                            <div><span className="text-muted-foreground text-xs">—</span></div>
                            <div><span className="text-muted-foreground text-xs">—</span></div>
                          </div>
                        ) : (
                          entries.map(([subject, gradesSet], i) => {
                            // Perfect numeric sorting using localeCompare
                            const grades = Array.from(gradesSet).sort((a, b) => 
                              a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
                            )
                            const isLast = i === entries.length - 1
                            return (
                              <div
                                key={`sub-grad-${i}`}
                                className={`grid grid-cols-[150px_1fr] w-full ${!isLast ? "border-b border-border" : ""}`}
                              >
                                {/* Subject perfectly adheres to the 150px header width */}
                                <div className="p-3 pl-4 flex items-start">
                                  <Badge
                                    variant="secondary"
                                    className={`text-xs whitespace-nowrap ${getSubjectBadgeColor(subject, i)}`}
                                  >
                                    {subject}
                                  </Badge>
                                </div>
                                {/* Grades perfectly aligns under the Grades header and auto-expands height */}
                                <div className="p-3 px-4 flex flex-wrap gap-1 items-start">
                                  {grades.length > 0 ? (
                                    grades.map((g) => (
                                      <Badge
                                        key={`${subject}-grade-${g}`}
                                        variant="outline"
                                        className="text-[11px] px-2 py-0.5 rounded-full"
                                      >
                                        {g}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground text-xs">—</span>
                                  )}
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge 
                        variant={getStatusBadgeVariant(teacher.status)}
                        className={getStatusBadgeClassName(teacher.status)}
                      >
                        {teacher.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {teacher.gender === "M" ? "Male" : teacher.gender === "F" ? "Female" : teacher.gender === "O" ? "Other" : "-"}
                    </TableCell>
                    <TableCell className="text-sm">{teacher.joined_on || "-"}</TableCell>
                    <TableCell className="flex items-center gap-2">
                      <Button 
                        variant="default" 
                        size="icon"
                        onClick={() => handleEditClick(teacher)}
                      >
                        <span className="sr-only">Edit</span>
                        <IconEdit className="h-4 w-4" />
                      </Button>
                      <Button 
                        type="button"
                        variant="destructive" 
                        size="icon"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleDeleteClick(teacher)
                        }}
                      >
                        <span className="sr-only">Delete</span>
                        <IconTrash className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm">
            Showing <span className="font-bold">{teachers.length}</span> of{" "}
            <span className="font-bold">{totalTeachers}</span> teachers (Page{" "}
            <span className="font-bold">{page}</span> of{" "}
            <span className="font-bold">{totalPages}</span>)
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="pagination-limit" className="text-sm text-muted-foreground">
              View:
            </Label>
            <Select
              value={String(limit)}
              onValueChange={(value) => {
                setLimit(Number(value))
                setPage(1)
              }}
            >
              <SelectTrigger id="pagination-limit" className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                <SelectItem value="150">150</SelectItem>
                <SelectItem value="200">200</SelectItem>
                <SelectItem value="250">250</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!hasPrev || loading}
          >
            Previous
          </Button>
          <div className="flex items-center gap-1">
            {pages.map((p, i) =>
              p === "ellipsis" ? (
                <span key={`ellipsis-${i}`} className="px-2">
                  ...
                </span>
              ) : (
                <Button
                  key={p}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(p)}
                  disabled={loading}
                >
                  {p}
                </Button>
              )
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={!hasNext || loading}
          >
            Next
          </Button>
        </div>
      </div>

      <AddTeacherDialog
        open={isAddDialogOpen}
        onOpenChange={(open) => {
          setIsAddDialogOpen(open)
          if (!open) {
            setEditingTeacherId(null)
          }
        }}
        onSuccess={handleAddSuccess}
        teacherId={editingTeacherId}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={isDeleteDialogOpen} 
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open)
          if (!open) {
            setTeacherToDelete(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Teacher</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{teacherToDelete?.teacher_name}</strong>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-500 hover:bg-red-600"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isSendFormOpen} onOpenChange={setIsSendFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Teacher Form</DialogTitle>
            <DialogDescription>
              Share this link. Anyone can open it and submit the teacher form.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Shareable link</Label>
            <Input value={teacherFormLink} readOnly />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSendFormOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              className="bg-black text-white"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(teacherFormLink)
                  toast.success("Link copied to clipboard!")
                } catch {
                  toast.error("Failed to copy link.")
                }
              }}
            >
              Copy Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}