"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { MyLeadsList } from "@/components/add-lead/MyLeadsList"
import { AddLeadDialog } from "@/components/add-lead/AddLeadDialog"
import { Button } from "@/components/ui/button"
import { IconPlus } from "@tabler/icons-react"

export default function AddLeadPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false)
  const [isAdmin, setIsAdmin] = React.useState(false)
  const [refreshTrigger, setRefreshTrigger] = React.useState(0)

  React.useEffect(() => {
    const adminStatus = (Cookies.get("auth_is_admin") ?? "false") === "true"
    setIsAdmin(adminStatus)
  }, [])

  const handleAddSuccess = React.useCallback(() => {
    // Trigger refresh by incrementing state
    setRefreshTrigger((prev) => prev + 1)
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
              <div className="px-4 lg:px-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold">{isAdmin ? "Member Leads" : "Add Lead"}</h1>
                    <p className="text-muted-foreground mt-2">
                      {isAdmin ? "View and manage member leads" : "View and create new leads"}
                    </p>
                  </div>
                  <Button
                    onClick={() => setIsAddDialogOpen(true)}
                    className="bg-black text-white"
                  >
                    <IconPlus className="mr-2 size-4" />
                    Add Lead
                  </Button>
                </div>
              </div>
              <div className="px-4 lg:px-6">
                <MyLeadsList key={refreshTrigger} />
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
      
      <AddLeadDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleAddSuccess}
      />
    </SidebarProvider>
  )
};