"use client"

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import QuizDashboard from "@/components/quiz/QuizDashboard"

export default function QuizPage() {
  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset>
        <SiteHeader />
        <div className="px-4 py-6">
          <QuizDashboard />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
