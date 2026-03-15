"use client"
import * as React from "react"
import Cookies from "js-cookie"
import Image from "next/image"
import {
  IconCalendar,
  IconCalendarEvent,
  IconCalendarCheck,
  IconDashboard,
  IconListDetails,
  IconUpload,
  IconUserPlus,
  IconUsers,
  IconClipboardCheck,
  IconPlus,
  IconSchool,
  IconBook,
  IconFileText,
  type Icon,
} from "@tabler/icons-react"

import { NavMain } from "@/components/layout/nav-main"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import type { AuthUser } from "@/services/authService"
import { Book, BookOpen } from "lucide-react"

type NavItem = {
  title: string
  url: string
  icon: Icon
}

const NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: IconDashboard,
  },
  {
    title: "Import Data",
    url: "/import-data",
    icon: IconUpload,
  },
  {
    title: "Member Management",
    url: "/member-management",
    icon: IconUsers,
  },
  {
    title: "Teacher Management",
    url: "/teacher-management",
    icon: IconSchool,
  },
  {
    title: "Curriculum Management",
    url: "/curriculum-management",
    icon: IconBook,
  },
  {
    title: "Leads Management",
    url: "/leads-management",
    icon: IconListDetails,
  },
  {
    title: "Add Lead",
    url: "/add-lead",
    icon: IconPlus,
  },
  {
    title: "Lead Assignment",
    url: "/lead-assignment",
    icon: IconUserPlus,
  },
  {
    title: "Demo Booking Form",
    url: "/demo-booking-form",
    icon: IconCalendar,
  },
  {
    title: "Demo Management",
    url: "/demo-management",
    icon: IconCalendarEvent,
  },
  {
    title: "Demo Scheduled",
    url: "/demo-scheduled",
    icon: IconCalendarCheck,
  },
  {
    title: "Task Management",
    url: "/task-management",
    icon: IconClipboardCheck,
  },
  {
    title: "Reminder Management",
    url: "/reminder-management",
    icon: IconClipboardCheck,
  }
  ,
  {
    title: "Teacher's IP",
    url: "/teacher-ip",
    icon: IconFileText,
  },
  {
    title: "Wise Courses",
    url: "/wise-courses",
    icon: IconSchool,
  },
  {
  title: "Quiz",
  url: "/quiz",
  icon: IconClipboardCheck,
  },
  {
    title: "Teacher's Availability",
    url: "/teacher-availability",
    icon: IconFileText,
  }
]

const NAV_ITEMS_NON_ADMIN = NAV_ITEMS.filter(
  (item) => item.url !== "/import-data" && item.url !== "/wise-courses"
)

// Sales members see a restricted CRM view
const NAV_ITEMS_SALES_MEMBER = NAV_ITEMS_NON_ADMIN.filter(
  (item) =>
    // Hide non-sales sections
    item.url !== "/member-management" &&
    item.url !== "/teacher-management" &&
    item.url !== "/curriculum-management" &&
    item.url !== "/curriculum-management" &&
    item.url !== "/reminder-management" &&
    item.url !== "/teacher-ip" &&
    item.url !== "/quiz" &&
    item.url !== "/teacher-availability"
)

// Teacher can only see Dashboard and Curriculum Management
const NAV_ITEMS_TEACHER = NAV_ITEMS.filter(
  (item) => item.url === "/dashboard" || item.url === "/curriculum-management" || item.url === "/teacher-availability"
)

function parseAuthUserCookie(): AuthUser | null {
  const stored = Cookies.get("auth_user")
  if (!stored) return null

  try {
    return JSON.parse(stored) as AuthUser
  } catch (error) {
    console.error("Failed to parse auth user cookie", error)
    return null
  }
}

export function AppSidebar(
  props: React.ComponentProps<typeof Sidebar>
) {
  const [authUser, setAuthUser] = React.useState<AuthUser | null>(null)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    const updateAuthUser = () => {
      setAuthUser(parseAuthUserCookie())
    }

    updateAuthUser()
    window.addEventListener("focus", updateAuthUser)

    return () => {
      window.removeEventListener("focus", updateAuthUser)
    }
  }, [])

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const navItems = React.useMemo(() => {
    const role = authUser?.role ?? Cookies.get("auth_user_role") ?? ""
    const designation = authUser?.designation ?? ""

    const normalizedRole = role.toLowerCase()
    const normalizedDesignation = designation.toLowerCase()

    const isSalesMemberExplicit =
      normalizedRole === "sales_member" ||
      normalizedRole === "sales" ||
      normalizedRole.includes("sales")

    // Treat any non-admin, non-manager, non-teacher with a sales-like role/designation as sales member.
    const isSalesMember =
      isSalesMemberExplicit ||
      normalizedDesignation.includes("sales") ||
      (!authUser?.is_admin && !authUser?.is_manager && !authUser?.is_teacher)

    // Teacher sees only Dashboard and Curriculum Management
    if (authUser?.is_teacher) {
      return NAV_ITEMS_TEACHER
    }

    // Sales member has a limited CRM view
    if (isSalesMember) {
      return NAV_ITEMS_SALES_MEMBER
    }

    // Admin sees all items with "Member Leads" instead of "Add Lead"
    if (authUser?.is_admin) {
      return NAV_ITEMS.map((item) => {
        if (item.url === "/add-lead") {
          return { ...item, title: "Member Leads" }
        }
        return item
      })
    }

    // Sales Manager sees all items except Import Data, Teacher Management, Demo Scheduled, and Curriculum Management (includes Add Lead)
    if (authUser?.is_manager) {
      return NAV_ITEMS_NON_ADMIN.filter(
        (item) => item.url !== "/teacher-management" && item.url !== "/demo-scheduled" && item.url !== "/curriculum-management"
      )
    }

    // Non-admin, non-manager users see limited items (includes Add Lead, excludes Teacher Management, Demo Scheduled, and Curriculum Management)
    return NAV_ITEMS_NON_ADMIN.filter(
      (item) =>
        item.url !== "/lead-assignment" &&
        item.url !== "/member-management" &&
        item.url !== "/teacher-management" &&
        item.url !== "/demo-scheduled"
    )
  }, [authUser?.is_admin, authUser?.is_manager, authUser?.is_teacher, authUser?.role, authUser?.designation])

  const sidebarUser = React.useMemo(() => {
    const name =
      authUser?.full_name ??
      authUser?.user_name ??
      Cookies.get("auth_user_name") ??
      "User"
    const email = authUser?.email ?? Cookies.get("auth_user_email") ?? ""
    const role = authUser?.role ?? Cookies.get("auth_user_role") ?? ""

    return {
      name,
      email,
      avatar: "",
      role,
    }
  }, [authUser])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="border-b-[1px] border-gray-300">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="py-2 -mx-2 flex items-center gap-2 hover:bg-transparent cursor-default"
            >
              <div>
                <Image
                  src="/logo.webp"
                  alt="Super Sheldon"
                  width={100}
                  height={100}
                  className="w-auto h-14 object-contain"
                />
                <span className="text-base font-semibold">Super Sheldon</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        {mounted ? (
          <NavUser user={sidebarUser} />
        ) : (
          <NavUser user={{ name: "User", email: "" }} />
        )}
      </SidebarFooter>
    </Sidebar>
  )
}