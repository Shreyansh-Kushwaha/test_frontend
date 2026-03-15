"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { toast } from "react-hot-toast"
import { IconUserPlus } from "@tabler/icons-react"
import { updateLeadManagement } from "@/services/leadsService"
import { fetchUsers, type ApiUser } from "@/services/userService"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { LeadManage } from "@/services/leadsService"

type AssignMemberDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  lead: LeadManage | null
  onSuccess?: () => void
}

export function AssignMemberDialog({
  open,
  onOpenChange,
  lead,
  onSuccess,
}: AssignMemberDialogProps) {
  const [users, setUsers] = React.useState<ApiUser[]>([])
  const [selectedUserId, setSelectedUserId] = React.useState<string>("")
  const [isAssigning, setIsAssigning] = React.useState(false)
  const [loadingUsers, setLoadingUsers] = React.useState(false)

  const token = Cookies.get("auth_token") ?? ""
  const tokenType = Cookies.get("auth_token_type") ?? "Bearer"

  React.useEffect(() => {
    if (open && users.length === 0) {
      const loadUsers = async () => {
        try {
          setLoadingUsers(true)
          const usersRes = await fetchUsers({ page: 1, limit: 1000 }, token, tokenType)
          setUsers(usersRes.users ?? [])
        } catch (err) {
          console.error("Failed to load users:", err)
          toast.error("Failed to load members")
        } finally {
          setLoadingUsers(false)
        }
      }
      void loadUsers()
    }
  }, [open, token, tokenType, users.length])

  React.useEffect(() => {
    if (open && lead) {
      setSelectedUserId(lead.assigned_to || "")
    } else if (!open) {
      setSelectedUserId("")
    }
  }, [open, lead])

  const handleAssign = async () => {
    if (!lead) return

    try {
      setIsAssigning(true)
      await updateLeadManagement(
        lead._id,
        { assigned_to: selectedUserId || null },
        token,
        tokenType
      )
      toast.success("Member assigned successfully!")
      onSuccess?.()
      onOpenChange(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to assign member."
      toast.error(message)
    } finally {
      setIsAssigning(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconUserPlus className="size-5" />
            Assign Member to Lead
          </DialogTitle>
          <DialogDescription>
            {lead && (
              <>
                Assign a member to lead: <strong>{lead.leadId}</strong> - {lead.student_name}
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="member-select">Assign to Member *</Label>
            <Select
              value={selectedUserId}
              onValueChange={setSelectedUserId}
              disabled={loadingUsers}
            >
              <SelectTrigger id="member-select" className="w-full">
                <SelectValue placeholder={loadingUsers ? "Loading members..." : "Select a member"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Not Assigned</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.full_name || user.user_name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isAssigning}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAssign}
            disabled={isAssigning || loadingUsers}
          >
            {isAssigning ? "Assigning..." : "Assign Member"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

