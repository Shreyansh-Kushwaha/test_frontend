import { z } from "zod"

export const designationSchema = z.enum(
  ["Admin", "Sales Manager", "Sales Member", "Teacher"],
  {
    message: "Please select a designation",
  }
)

// Base schema without refinements
const baseMemberSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address"),
  username: z.string().min(1, "Username is required"),
  phoneNumber: z
    .string()
    .max(20, "Phone number is too long")
    .optional(),
  designation: designationSchema,
  password: z.string().optional(),
  salesManagerId: z.string().optional(),
  salesMemberId: z.string().optional(),
  teacherId: z.string().optional(),
})

// Add member schema with required password
const baseAddMemberSchema = baseMemberSchema.extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
})

// Add refinements to both schemas
export const memberSchema = baseMemberSchema.refine(
  (data) => {
    // Phone number is required for Admin and Sales Manager, optional for Sales Member and Teacher
    if (data.designation !== "Sales Member" && data.designation !== "Teacher" && !data.phoneNumber) {
      return false
    }
    return true
  },
  {
    message: "Phone number is required",
    path: ["phoneNumber"],
  }
).refine(
  (data) => {
    // Sales Manager ID is required for Sales Member
    if (data.designation === "Sales Member" && !data.salesManagerId) {
      return false
    }
    return true
  },
  {
    message: "Sales Manager is required for Sales Members",
    path: ["salesManagerId"],
  }
)

export const addMemberSchema = baseAddMemberSchema.refine(
  (data) => {
    // Phone number is required for Admin and Sales Manager, optional for Sales Member and Teacher
    if (data.designation !== "Sales Member" && data.designation !== "Teacher" && !data.phoneNumber) {
      return false
    }
    return true
  },
  {
    message: "Phone number is required",
    path: ["phoneNumber"],
  }
).refine(
  (data) => {
    // Sales Manager ID is required for Sales Member
    if (data.designation === "Sales Member" && !data.salesManagerId) {
      return false
    }
    return true
  },
  {
    message: "Sales Manager is required for Sales Members",
    path: ["salesManagerId"],
  }
)

export const editMemberSchema = memberSchema

export type MemberDesignation = z.infer<typeof designationSchema>
export type MemberFormValues = z.infer<typeof memberSchema>
export type AddMemberFormValues = z.infer<typeof addMemberSchema>
export type EditMemberFormValues = z.infer<typeof editMemberSchema>

export type Member = {
  id: string
  fullName: string
  email: string
  username: string
  phoneNumber: string
  designation: MemberDesignation
  isAdmin: boolean
  isManager: boolean
  isTeacher: boolean
  salesManagerId?: string | null
  salesMemberId?: string | null
  teacherId?: string | null
  createdAt?: string
  updatedAt?: string
  assignedResources?: string[]
}
