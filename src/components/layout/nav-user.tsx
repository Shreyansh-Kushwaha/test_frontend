"use client"

import * as React from "react"
import {
  IconDotsVertical,
  IconLogout,
  IconUserCircle,
} from "@tabler/icons-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import Cookies from "js-cookie"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

type NavUserProps = {
  user?: {
    name?: string
    email?: string
    avatar?: string
    role?: string
  }
}

function getInitials(name?: string) {
  if (!name) return "US"
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("")
  return initials || "US"
}

export function NavUser({ user }: NavUserProps) {
  const { isMobile } = useSidebar()
  const router = useRouter()
  const displayName = user?.name?.trim() || "User"
  const displayEmail = user?.email ?? ""
  const displayAvatar = user?.avatar ?? ""
  const displayRole = user?.role ?? ""
  const initials = getInitials(displayName)

  const handleLogout = React.useCallback(() => {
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
    cookiesToRemove.forEach((cookieName) => Cookies.remove(cookieName, { path: "/" }))
    router.push("/auth/login")
    router.refresh()
  }, [router])

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>

          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="group data-[state=open]:bg-[#111] border-[1px] border-black/20 data-[state=open]:text-white cursor-pointer transition-colors"
            >
              <div
                className={cn(
                  "h-8 w-8 flex items-center justify-center rounded-lg font-semibold uppercase border border-black transition-colors",
                  "bg-white text-black  group-data-[state=open]:bg-white group-data-[state=open]:text-black"
                )}
              >
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold group-data-[state=open]:text-white">{displayName}</span>
                <span className="truncate text-xs font-medium text-muted-foreground group-data-[state=open]:text-white">{displayRole}</span>
              </div>
              <IconDotsVertical className="ml-auto size-4 text-black transition-colors group-data-[state=open]:text-white" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>


          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                {/* ✅ Custom user circle again */}
                <div className="h-8 w-8 flex items-center justify-center rounded-lg bg-[#111] text-white font-semibold uppercase">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{displayName}</span>
                  {displayEmail && (
                    <span className="truncate text-xs text-muted-foreground">
                      {displayEmail}
                    </span>
                  )}
                </div>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem>
                <IconUserCircle />
                Account
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                className="cursor-pointer hover:bg-red-500 hover:text-white focus:bg-red-500 focus:text-white"
                onSelect={(event) => {
                  event.preventDefault()
                  handleLogout()
                }}
              >
                <IconLogout className="cursor-pointer hover:bg-red-500 hover:text-white focus:bg-red-500 focus:text-white" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
