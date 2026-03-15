"use client"

import * as React from "react"
import Cookies from "js-cookie"
import { IconEye, IconEyeOff, IconArrowLeft } from "@tabler/icons-react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "react-hot-toast"
import Link from "next/link"

import { login, sendOTP, verifyOTP } from "@/services/authService"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [step, setStep] = React.useState<1 | 2>(1) // 1: email/password, 2: OTP
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [verificationToken, setVerificationToken] = React.useState("")
  const [otp, setOtp] = React.useState(["", "", "", "", "", ""])
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const otpInputRefs = React.useRef<(HTMLInputElement | null)[]>([])

  // Handle OTP input change
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return // Only allow digits

    const newOtp = [...otp]
    newOtp[index] = value.slice(-1) 
    setOtp(newOtp)

    // Auto-focus next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  // Handle OTP input key events
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus()
    }
  }

  // Handle paste OTP
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData("text").slice(0, 6)
    if (!/^\d+$/.test(pastedData)) return

    const newOtp = pastedData.split("").concat(Array(6 - pastedData.length).fill(""))
    setOtp(newOtp.slice(0, 6))
    
    // Focus the last filled input or the last input
    const lastIndex = Math.min(pastedData.length - 1, 5)
    otpInputRefs.current[lastIndex]?.focus()
  }

  // Step 1: Send OTP
  const handleSendOTP = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const emailValue = formData.get("email")
    const passwordValue = formData.get("password")

    if (typeof emailValue !== "string" || typeof passwordValue !== "string") {
      setError("Please enter both email and password.")
      setIsLoading(false)
      return
    }

    try {
      // Store email and password for later login
      setEmail(emailValue)
      setPassword(passwordValue)

      // Send OTP
      const otpResponse = await sendOTP({ email: emailValue })
      setVerificationToken(otpResponse.verification_token)
      
      // Move to step 2
      setStep(2)
      toast.success("OTP has been sent to your email.")
      
      // Focus first OTP input
      setTimeout(() => {
        otpInputRefs.current[0]?.focus()
      }, 100)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to send OTP. Please try again."
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Step 2: Verify OTP and Login
const handleVerifyOTPAndLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const otpValue = otp.join("")
    if (otpValue.length !== 6) {
      setError("Please enter the complete 6-digit OTP.")
      return
    }

    setIsLoading(true)

    try {
      const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  
      await verifyOTP({
        verification_token: verificationToken,
        otp: otpValue,
        timezone: userTimezone, 
      })

      // OTP verified, now login
      const response = await login({ email, password })
      const cookieOptions = {
        expires: 7,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
      }

      Cookies.set("auth_token", response.access_token, cookieOptions)
      Cookies.set("auth_token_type", response.token_type, cookieOptions)
      Cookies.set("auth_user", JSON.stringify(response.user), cookieOptions)
      Cookies.set("auth_is_admin", response.user.is_admin ? "true" : "false", cookieOptions)
      Cookies.set("auth_user_id", response.user.id, cookieOptions)
      Cookies.set(
        "auth_user_name",
        response.user.full_name ?? response.user.user_name,
        cookieOptions
      )
      Cookies.set("auth_user_email", response.user.email, cookieOptions)
      Cookies.set(
        "auth_is_manager",
        response.user.is_manager ? "true" : "false",
        cookieOptions
      )
      Cookies.set(
        "auth_user_role",
        response.user.designation ??
          (response.user.is_admin
            ? "Admin"
            : response.user.is_manager
              ? "Manager"
              : "User"),
        cookieOptions
      )

      const redirectTo = searchParams?.get("redirectTo") ?? "/dashboard"
      toast.success("Signed in successfully.")
      router.push(redirectTo)
      router.refresh()
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to verify OTP or sign in. Please try again."
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Go back to step 1
  const handleBackToStep1 = () => {
    setStep(1)
    setOtp(["", "", "", "", "", ""])
    setError(null)
    setVerificationToken("")
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="relative overflow-hidden animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
        <CardContent className="relative z-10">
          {step === 1 ? (
            // Step 1: Email and Password
            <form onSubmit={handleSendOTP} className="space-y-5">
              <FieldGroup>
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
                  <div className="flex items-center justify-between mb-2">
                    <FieldLabel htmlFor="password" className="text-sm font-medium">
                      Password
                    </FieldLabel>
                    <Link
                      href="/auth/forgot-password"
                      className="text-sm text-primary hover:text-primary/80 transition-colors duration-200 font-medium"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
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
                        Sending OTP...
                      </span>
                    ) : (
                      "Continue"
                    )}
                  </Button>
                </Field>
              </FieldGroup>
            </form>
          ) : (
            // Step 2: OTP Verification
            <form onSubmit={handleVerifyOTPAndLogin} className="space-y-5">
              <FieldGroup>
                <div className="flex items-center gap-2 mb-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleBackToStep1}
                    className="p-0 h-auto"
                  >
                    <IconArrowLeft className="h-5 w-5" />
                  </Button>
                  <div>
                    <h3 className="text-lg font-semibold">Enter OTP</h3>
                    <p className="text-sm text-muted-foreground">
                      We&apos;ve sent a 6-digit code to {email}
                    </p>
                  </div>
                </div>

                <Field>
                  <FieldLabel className="text-sm font-medium text-center block mb-4">
                    Enter the 6-digit code
                  </FieldLabel>
                  <div className="flex justify-center gap-2">
                    {otp.map((digit, index) => (
                      <Input
                        key={index}
                        ref={(el) => {
                          otpInputRefs.current[index] = el
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={index === 0 ? handleOtpPaste : undefined}
                        className="h-14 w-14 text-center text-2xl font-semibold transition-all duration-300 focus:scale-110 focus:shadow-lg"
                        required
                      />
                    ))}
                  </div>
                </Field>
                
                <Field>
                  {error && (
                    <p className="mb-2 text-sm font-medium text-red-500 text-center">{error}</p>
                  )}
                  <Button 
                    variant="black"
                    type="submit" 
                    className="w-full h-10 text-base font-semibold"
                    disabled={isLoading || otp.join("").length !== 6}
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Verifying...
                      </span>
                    ) : (
                      "Verify & Sign In"
                    )}
                  </Button>
                  
                  <div className="text-center mt-4">
                    <button
                      type="button"
                      onClick={handleBackToStep1}
                      className="text-sm text-primary hover:text-primary/80 font-medium transition-colors duration-200"
                    >
                      Change email
                    </button>
                  </div>
                </Field>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
