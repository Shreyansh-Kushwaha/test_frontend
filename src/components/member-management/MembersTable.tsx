"use client"

import * as React from "react"
import { IconEdit, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Member, MemberDesignation } from "./types"

// Badge colors for each designation
const DESIGNATION_COLORS: Record<MemberDesignation, { bg: string; text: string }> = {
  "Admin": { bg: "#111", text: "#FFFFFF" },           // Red / Deep Crimson
  "Sales Manager": { bg: "#3949AB", text: "#FFFFFF" },   // Indigo / Deep Blue
  "Sales Member": { bg: "#00897B", text: "#FFFFFF" },    // Teal / Green-Blue
  "Teacher": { bg: "#FBC02D", text: "#000000" },         // Amber / Warm Yellow
}

interface MembersTableProps {
  members: Member[]
  currentPage: number
  itemsPerPage: number
  totalMembers: number
  onEdit: (member: Member) => void
  onDelete: (member: Member) => void
  onPageChange: (page: number) => void
  isLoading?: boolean
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export function MembersTable({
  members,
  currentPage,
  itemsPerPage,
  totalMembers,
  onEdit,
  onDelete,
  onPageChange,
  isLoading = false,
}: MembersTableProps) {
  const safeItemsPerPage = Math.max(1, itemsPerPage)
  const totalPages = Math.ceil(totalMembers / safeItemsPerPage)

  const renderPagination = () => {
    if (totalPages <= 1) return null

    const maxVisiblePages = 5
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1)
    }

    const pages = []
    if (startPage > 1) {
      pages.push(
        <Button
          key={1}
          variant={currentPage === 1 ? "default" : "outline"}
          size="sm"
          onClick={() => onPageChange(1)}
          className="w-8 h-8 p-0"
        >
          1
        </Button>
      )
      if (startPage > 2) {
        pages.push(
          <span key="ellipsis-start" className="px-1">
            ...
          </span>
        )
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <Button
          key={i}
          variant={currentPage === i ? "default" : "outline"}
          size="sm"
          onClick={() => onPageChange(i)}
          className="w-8 h-8 p-0"
        >
          {i}
        </Button>
      )
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(
          <span key="ellipsis-end" className="px-1">
            ...
          </span>
        )
      }
      pages.push(
        <Button
          key={totalPages}
          variant={currentPage === totalPages ? "default" : "outline"}
          size="sm"
          onClick={() => onPageChange(totalPages)}
          className="w-8 h-8 p-0"
        >
          {totalPages}
        </Button>
      )
    }

    return pages
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Members</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader >
              <TableRow className="bg-black/80 text-md text-white">
                <TableHead className="text-white">Sr.No</TableHead>
                <TableHead className="text-white">Member</TableHead>
                <TableHead className="text-white">Email</TableHead>
                <TableHead className="text-white">Phone</TableHead>
                <TableHead className="text-white">Username</TableHead>
                <TableHead className="text-white">Designation</TableHead>
                <TableHead className="text-white">Roles</TableHead>
                <TableHead className="text-white">Assigned Resources</TableHead>
                <TableHead className="text-white text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    <TableCell className="text-white">
                       <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="flex flex-col gap-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Skeleton className="h-6 w-16" />
                        <Skeleton className="h-6 w-16" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-6 w-16" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : members.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No members found.
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member, index) => (
                  <TableRow key={member.id}>
                    <TableCell className="text-center">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {getInitials(member.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{member.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{member.phoneNumber || "-"}</TableCell>
                    <TableCell>{member.username}</TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline"
                        className="hover:opacity-90"
                      >
                        {member.designation}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {member.isAdmin && (
                          <Badge 
                            style={{ backgroundColor: "#111", color: "#FFFFFF" }}
                            className="hover:opacity-90"
                          >
                            Admin
                          </Badge>
                        )}
                        {member.isManager && !member.isAdmin && (
                          <Badge 
                            style={{ backgroundColor: "#6A1B9A", color: "#FFFFFF" }}
                            className="hover:opacity-90"
                          >
                            Manager
                          </Badge>
                        )}
                        {member.isTeacher && (
                          <Badge 
                            style={{ backgroundColor: "#43A047", color: "#ffffff" }}
                            className="hover:opacity-90"
                          >
                            Teacher
                          </Badge>
                        )}
                        {!member.isAdmin && !member.isManager && !member.isTeacher && (
                          <Badge 
                            style={{ backgroundColor: "#FF6200", color: "#FFFFFF" }}
                            className="hover:opacity-90"
                          >
                            Member
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {member.assignedResources && member.assignedResources.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {member.assignedResources.map((resource, idx) => (
                            <Badge key={idx} variant="secondary" className="font-normal text-xs">
                              {resource}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(member)}
                        >
                          <IconEdit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(member)}
                        >
                          <IconTrash className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Showing{" "}
              {totalMembers === 0
                ? 0
                : (currentPage - 1) * safeItemsPerPage + 1}{" "}
              to{" "}
              {totalMembers === 0
                ? 0
                : Math.min(currentPage * safeItemsPerPage, totalMembers)}{" "}
              of {totalMembers} members
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">{renderPagination()}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}