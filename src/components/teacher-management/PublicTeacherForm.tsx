"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"

import { AddTeacherDialog } from "./AddTeacherDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function PublicTeacherFormPage() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const tokenType = searchParams.get("tokenType") ?? "Bearer"
  const apiBase = searchParams.get("apiBase") ?? ""

  const [open, setOpen] = React.useState(true)
  const [submitted, setSubmitted] = React.useState(false)

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Invalid form link</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            This link is missing access information. Please ask the sender to generate the link again.
          </CardContent>
        </Card>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Submitted Successfully</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your details have been submitted.
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Teacher Form</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-muted-foreground">
            Click below to fill and submit your details.
          </div>
          <Button className="w-full" onClick={() => setOpen(true)}>
            Open Form
          </Button>
        </CardContent>
      </Card>

      <AddTeacherDialog
        open={open}
        onOpenChange={setOpen}
        onSuccess={() => setSubmitted(true)}
        teacherId={null}
        authToken={token}
        authTokenType={tokenType}
        apiBase={apiBase || undefined}
      />
    </div>
  )
}