"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { IconTrendingUp, IconUsers, IconUserCheck, IconUserX, IconCalendar, IconCalendarCheck, IconCalendarX, IconClock } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { DashboardData } from "@/services/leadsService"

export function SectionCards({ data }: { data: DashboardData }) {
  const isAdmin = (Cookies.get("auth_is_admin") ?? "false") === "true"
  const isManager = (Cookies.get("auth_is_manager") ?? "false") === "true"
  const isAdminOrManager = isAdmin || isManager

  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
        <CardHeader>
          <CardDescription>Total Leads</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {data.total_leads}
          </CardTitle>
        </CardHeader>
      </Card>
      {isAdminOrManager && (
        <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
          <CardHeader>
            <CardDescription>Assigned Leads</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {data.total_assigned}
            </CardTitle>
          </CardHeader>
        </Card>
      )}
      {isAdminOrManager && (
        <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
          <CardHeader>
            <CardDescription>Unassigned Leads</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {data.total_unassigned}
            </CardTitle>
          </CardHeader>
        </Card>
      )}
      {isAdminOrManager && (
        <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
          <CardHeader>
            <CardDescription>Total Users</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {data.total_users || data.users_with_assigned_leads}
            </CardTitle>
          </CardHeader>
        </Card>
      )}
      <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
        <CardHeader>
          <CardDescription>Demo Booked</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {data.total_demo_booked}
          </CardTitle>
        </CardHeader>
      </Card>
      <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
        <CardHeader>
          <CardDescription>Pending Demos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {data.total_pending_demos}
          </CardTitle>
        </CardHeader>
      </Card>
      <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
        <CardHeader>
          <CardDescription>Confirmed Demos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {data.total_confirmed_demos}
          </CardTitle>
        </CardHeader>
      </Card>
      <Card className="@container/card bg-gradient-to-br from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent shadow-xs">
        <CardHeader>
          <CardDescription>Cancelled Demos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {data.total_cancelled_demos}
          </CardTitle>
        </CardHeader>
      </Card>
    </div>
  )
}

