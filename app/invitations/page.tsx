"use client"

import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { InvitationsDashboard } from "@/components/dashboard/invitations-dashboard"
import type { User } from "@/lib/types"

export default function InvitationsPage() {
  const { data: session, status } = useSession()

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    redirect("/auth")
  }

  const user: User = {
    id: session!.user.id,
    email: session!.user.email!,
    name: session!.user.name || undefined,
    image: session!.user.image || undefined,
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <div className="flex items-center gap-2">
            <h1 className="font-semibold">Household Manager</h1>
          </div>
          <div className="ml-auto">
            <a href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
              Back to Dashboard
            </a>
          </div>
        </div>
      </header>
      <main className="container mx-auto p-6">
        <InvitationsDashboard user={user} />
      </main>
    </div>
  )
}
