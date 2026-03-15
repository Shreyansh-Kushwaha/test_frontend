"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"
import Link from "next/link"

import { forgotPassword } from "@/services/authService"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isSuccess, setIsSuccess] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    if (!email) {
      setError("Please enter your email address.")
      setIsLoading(false)
      return
    }

    try {
      await forgotPassword({ email })
      setIsSuccess(true)
      toast.success("If the email exists, a password reset link has been sent to your email.")
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to send password reset email. Please try again."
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
                <h3 className="text-lg font-semibold">Check Your Email</h3>
                <p className="text-sm text-muted-foreground">
                  If an account with {email} exists, we&apos;ve sent a password reset link to your
                  email address. Please check your inbox and follow the instructions.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  variant="black"
                  onClick={() => router.push("/auth/login")}
                  className="w-full h-10 text-base font-semibold"
                >
                  Back to Login
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSuccess(false)
                    setEmail("")
                  }}
                  className="w-full h-10 text-base font-semibold"
                >
                  Send Another Email
                </Button>
              </div>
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
                <h2 className="text-2xl font-bold">Forgot Password?</h2>
                <p className="text-sm text-muted-foreground">
                  Enter your email address and we&apos;ll send you a link to reset your password.
                </p>
              </div>

              <Field>
                <FieldLabel htmlFor="email" className="text-sm font-medium">
                  Email Address
                </FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 transition-all duration-300 focus:scale-[1.02] focus:shadow-lg"
                />
              </Field>

              <Field>
                {error && (
                  <p className="mb-2 text-sm font-medium text-red-500">{error}</p>
                )}
                <Button
                  variant="black"
                  type="submit"
                  className="w-full h-10 text-base font-semibold"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    "Send Reset Link"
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

