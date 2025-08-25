"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MealTracker } from "./meal-tracker"
import { ExpenseTracker } from "./expense-tracker"
import { HouseholdMembers } from "./household-members"
import { Reports } from "./reports"
import { ContributionTracker } from "./contribution-tracker"
import { RefreshProvider } from "@/lib/refresh-context"
import type { Household, User } from "@/lib/types"
import { Utensils, Receipt, Users, BarChart3, DollarSign, Calendar } from "lucide-react"
import { MealParticipation } from "./meal-participation"

interface DashboardTabsProps {
  user: User
  household: Household
}

export function DashboardTabs({ user, household }: DashboardTabsProps) {
  return (
    <RefreshProvider>
      <Tabs defaultValue="meals" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="meals" className="flex items-center gap-2">
            <Utensils className="h-4 w-4" />
            Meals
          </TabsTrigger>
          <TabsTrigger value="participation" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Participation
          </TabsTrigger>
          <TabsTrigger value="expenses" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            Expenses
          </TabsTrigger>
          <TabsTrigger value="contributions" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Contributions
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Members
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Reports
          </TabsTrigger>
        </TabsList>

        <TabsContent value="meals">
          <MealTracker user={user} household={household} />
        </TabsContent>

        <TabsContent value="participation">
          <MealParticipation user={user} household={household} />
        </TabsContent>

        <TabsContent value="expenses">
          <ExpenseTracker user={user} household={household} />
        </TabsContent>

        <TabsContent value="contributions">
          <ContributionTracker user={user} household={household} />
        </TabsContent>

        <TabsContent value="members">
          <HouseholdMembers user={user} household={household} />
        </TabsContent>

        <TabsContent value="reports">
          <Reports user={user} household={household} />
        </TabsContent>
      </Tabs>
    </RefreshProvider>
  )
}
