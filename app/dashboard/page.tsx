"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { HouseholdSelector } from "@/components/dashboard/household-selector"
import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs"
import type { Household, User } from "@/lib/types"

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const [selectedHousehold, setSelectedHousehold] = useState<Household | null>(null)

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

  const handleHouseholdSelect = (household: Household) => {
    setSelectedHousehold(household)
  }

  const handleHouseholdChange = () => {
    setSelectedHousehold(null)
  }

  if (!selectedHousehold) {
    return <HouseholdSelector onHouseholdSelect={handleHouseholdSelect} />
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav user={user} household={selectedHousehold} onHouseholdChange={handleHouseholdChange} />
      <main className="container mx-auto p-6">
        <DashboardTabs user={user} household={selectedHousehold} />
      </main>
    </div>
  )
}
