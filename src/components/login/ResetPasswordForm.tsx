"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "react-hot-toast"
import Link from "next/link"
import { IconEye, IconEyeOff } from "@tabler/icons-react"

import { resetPassword } from "@/services/authService"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [resetToken, setResetToken] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isSuccess, setIsSuccess] = React.useState(false)

  React.useEffect(() => {
    // Get token from URL query params
    const token = searchParams?.get("token") || searchParams?.get("reset_token")
    if (token) {
      setResetToken(token)
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (!resetToken) {
      setError("Reset token is missing. Please use the link from your email.")
      return
    }

    if (!password) {
      setError("Please enter a new password.")
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.")
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setIsLoading(true)

    try {
      await resetPassword({
        reset_token: resetToken,
        password: password,
      })
      setIsSuccess(true)
      toast.success("Password has been reset successfully.")
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push("/auth/login")
      }, 2000)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reset password. Please try again."
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="relative overflow-hidden animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
          <CardContent className="relative z-10 pt-6">
            <div className="space-y-5 text-center">
              <div className="space-y-2">
                <div className="mx-auto w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold">Password Reset Successful</h3>
                <p className="text-sm text-muted-foreground">
                  Your password has been reset successfully. You will be redirected to the login
                  page shortly.
                </p>
              </div>
              <Button
                variant="black"
                onClick={() => router.push("/auth/login")}
                className="w-full h-10 text-base font-semibold"
              >
                Go to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="relative overflow-hidden animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
        <CardContent className="relative z-10">
          <form onSubmit={handleSubmit} className="space-y-5">
            <FieldGroup>
              <div className="space-y-2 mb-4">
                <h2 className="text-2xl font-bold">Reset Password</h2>
                <p className="text-sm text-muted-foreground">
                  Enter your new password below.
                </p>
              </div>

              {!resetToken && (
                <Field>
                  <FieldLabel htmlFor="reset_token" className="text-sm font-medium">
                    Reset Token
                  </FieldLabel>
                  <Input
                    id="reset_token"
                    name="reset_token"
                    type="text"
                    placeholder="Enter reset token from email"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="h-11 transition-all duration-300 focus:scale-[1.02] focus:shadow-lg"
                  />
                </Field>
              )}

              <Field>
                <FieldLabel htmlFor="password" className="text-sm font-medium">
                  New Password
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pr-10 transition-all duration-300 focus:scale-[1.02] focus:shadow-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <IconEyeOff className="h-5 w-5" />
                    ) : (
                      <IconEye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Password must be at least 6 characters long.
                </p>
              </Field>

              <Field>
                <FieldLabel htmlFor="confirm_password" className="text-sm font-medium">
                  Confirm New Password
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="confirm_password"
                    name="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 pr-10 transition-all duration-300 focus:scale-[1.02] focus:shadow-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 focus:outline-none"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <IconEyeOff className="h-5 w-5" />
                    ) : (
                      <IconEye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </Field>

              <Field>
                {error && (
                  <p className="mb-2 text-sm font-medium text-red-500">{error}</p>
                )}
                <Button
                  variant="black"
                  type="submit"
                  className="w-full h-10 text-base font-semibold"
                  disabled={isLoading || !resetToken}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Resetting...
                    </span>
                  ) : (
                    "Reset Password"
                  )}
                </Button>

                <div className="text-center mt-4">
                  <Link
                    href="/auth/login"
                    className="text-sm text-primary hover:text-primary/80 font-medium transition-colors duration-200"
                  >
                    Back to Login
                  </Link>
                </div>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

