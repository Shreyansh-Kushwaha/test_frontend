import { Suspense } from "react"
import { LoginForm } from "@/components/login/AuthLogin"
import Image from "next/image"

function LoginFormFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="relative overflow-hidden rounded-lg border bg-card p-6">
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="h-4 w-24 bg-muted animate-pulse rounded" />
            <div className="h-10 w-full bg-muted animate-pulse rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-muted animate-pulse rounded" />
            <div className="h-10 w-full bg-muted animate-pulse rounded" />
          </div>
          <div className="h-10 w-full bg-muted animate-pulse rounded" />
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* Animated background gradients */}
      
      <div className="relative z-10 w-full max-w-md space-y-8 animate-in fade-in-0 zoom-in-95 duration-700">
        {/* Logo Section */}
        <div className="flex flex-col items-center gap-4 animate-in fade-in-0 slide-in-from-top-4 duration-700">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
            <Image
              src="/logo.webp"
              alt="Super Sheldon"
              width={120}
              height={120}
              className="relative w-auto h-20 object-contain drop-shadow-lg"
            />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-3xl font-bold">
              Super Sheldon
            </h1>
            <p className="text-sm text-muted-foreground font-medium">Pre Sales CRM</p>
          </div>
        </div>

        {/* Login Form */}
        <Suspense fallback={<LoginFormFallback />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}

