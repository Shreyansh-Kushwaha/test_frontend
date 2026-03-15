"use client"

import * as React from "react"
import { format } from "date-fns"
import { IconCalendar, IconUser, IconMapPin, IconFolder, IconFile, IconShare } from "@tabler/icons-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { DashboardActivity, LeadActivity, CurriculumActivity } from "@/services/leadsService"

// Type guard to check if activity is a curriculum activity
function isCurriculumActivity(activity: DashboardActivity): activity is CurriculumActivity {
  return activity.category === "curriculum" || 
    activity.type === "folder_shared" || 
    activity.type === "file_shared"
}

// Type guard to check if activity is a lead activity
function isLeadActivity(activity: DashboardActivity): activity is LeadActivity {
  return !isCurriculumActivity(activity)
}

export function RecentActivity({ activities }: { activities: DashboardActivity[] }) {
  const getActivityBadge = (type: string, category?: string) => {
    // Curriculum activity badges
    if (category === "curriculum" || type === "folder_shared" || type === "file_shared") {
      switch (type) {
        case "folder_shared":
          return (
            <Badge className="bg-purple-500 hover:bg-purple-600">
              <IconFolder className="size-3 mr-1" />
              Folder Shared
            </Badge>
          )
        case "file_shared":
          return (
            <Badge className="bg-emerald-500 hover:bg-emerald-600">
              <IconFile className="size-3 mr-1" />
              File Shared
            </Badge>
          )
        default:
          return <Badge variant="outline">{type}</Badge>
      }
    }

    // Lead activity badges
    switch (type) {
      case "demo_cancelled":
        return <Badge variant="destructive">Cancelled</Badge>
      case "demo_rescheduled":
        return <Badge variant="default" className="bg-blue-500">Rescheduled</Badge>
      case "updated":
        return <Badge variant="secondary">Updated</Badge>
      default:
        return <Badge variant="outline">{type}</Badge>
    }
  }

  const formatTimestamp = (timestamp: string) => {
    try {
      const date = new Date(timestamp)
      return format(date, "MMM dd, yyyy HH:mm")
    } catch {
      return timestamp
    }
  }

  const getActivityKey = (activity: DashboardActivity, index: number) => {
    if (isCurriculumActivity(activity)) {
      return `curriculum-${activity.folder_id || activity.file_id}-${index}`
    }
    return `lead-${activity.lead_id}-${index}`
  }

  const renderLeadActivityRow = (activity: LeadActivity) => (
    <>
      <TableCell className="font-medium">{activity.lead_name}</TableCell>
      <TableCell className="max-w-[200px] truncate">{activity.description}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <IconUser className="size-4 text-muted-foreground" />
          {activity.assigned_to}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <IconMapPin className="size-4 text-muted-foreground" />
          {activity.country}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{activity.crm_stage}</Badge>
      </TableCell>
    </>
  )

  const renderCurriculumActivityRow = (activity: CurriculumActivity) => (
    <>
      <TableCell className="font-medium">
        <div className="flex items-center gap-2">
          {activity.type === "folder_shared" ? (
            <IconFolder className="size-4 text-purple-500" />
          ) : (
            <IconFile className="size-4 text-emerald-500" />
          )}
          {activity.folder_name || activity.file_name}
        </div>
      </TableCell>
      <TableCell className="max-w-[200px] truncate">{activity.description}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <IconShare className="size-4 text-muted-foreground" />
          {activity.assigned_to}
          {activity.assigned_count > 0 && (
            <Badge variant="secondary" className="ml-1 text-xs">
              +{activity.assigned_count}
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2 text-muted-foreground">
          <IconUser className="size-4" />
          {activity.created_by}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
          Curriculum
        </Badge>
      </TableCell>
    </>
  )

  return (
    <Card className="mx-4 lg:mx-6">
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Latest updates on leads and curriculum</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No recent activity</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.map((activity, index) => (
                <TableRow key={getActivityKey(activity, index)}>
                  <TableCell>
                    {getActivityBadge(
                      activity.type, 
                      isCurriculumActivity(activity) ? "curriculum" : undefined
                    )}
                  </TableCell>
                  {isCurriculumActivity(activity) 
                    ? renderCurriculumActivityRow(activity)
                    : renderLeadActivityRow(activity)
                  }
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <IconCalendar className="size-4 text-muted-foreground" />
                      {formatTimestamp(activity.timestamp)}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

