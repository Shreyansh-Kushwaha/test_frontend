"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { SectionCards } from "@/components/dashboard/section-cards"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { fetchDashboard, type DashboardData } from "@/services/leadsService"
import { Skeleton } from "@/components/ui/skeleton"

export default function Page() {
  const [dashboardData, setDashboardData] = React.useState<DashboardData | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true)
        const token = Cookies.get("auth_token") ?? ""
        const tokenType = Cookies.get("auth_token_type") ?? "Bearer"
        const response = await fetchDashboard(token, tokenType)
        setDashboardData(response.data)
      } catch (error) {
        console.error("Failed to load dashboard:", error)
      } finally {
        setLoading(false)
      }
    }
    void loadDashboard()
  }, [])

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main select-none flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              {loading ? (
                <>
                  <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-32" />
                    ))}
                  </div>
                  <Skeleton className="mx-4 lg:mx-6 h-64" />
                </>
              ) : dashboardData ? (
                <>
                  <SectionCards data={dashboardData} />
                  <RecentActivity activities={dashboardData.recent_activity} />
                </>
              ) : null}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

