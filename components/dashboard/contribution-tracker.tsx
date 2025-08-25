"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useRefresh } from "@/lib/refresh-context"
import type { Household, User, Contribution, HouseholdMember } from "@/lib/types"
import { Plus, DollarSign, TrendingUp, Users, Shield, RefreshCw, Bug } from "lucide-react"
import { format } from "date-fns"

interface ContributionTrackerProps {
  user: User
  household: Household
}

interface MemberBalance {
  id: string
  name: string
  email: string
  totalPaidExpenses: number
  totalOwes: number
  totalUnpaidSplits: number
  totalPaidSplits: number
  totalContributions: number
  netBalance: number
  status: "owed" | "owes"
}

export function ContributionTracker({ user, household }: ContributionTrackerProps) {
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [members, setMembers] = useState<HouseholdMember[]>([])
  const [memberBalances, setMemberBalances] = useState<MemberBalance[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const { toast } = useToast()
  const { refreshTrigger, triggerRefresh } = useRefresh()

  useEffect(() => {
    fetchData()
  }, [refreshTrigger]) // Add refreshTrigger as dependency

  const fetchData = async () => {
    try {
      console.log("Contribution Tracker: Fetching data...")

      // Fetch contributions
      const contributionsResponse = await fetch(`/api/contributions?householdId=${household.id}`)
      const contributionsData = contributionsResponse.ok ? await contributionsResponse.json() : []

      // Fetch household members
      const membersResponse = await fetch(`/api/household-members?householdId=${household.id}`)
      const membersData = membersResponse.ok ? await membersResponse.json() : []

      // Fetch member balances
      const balancesResponse = await fetch(`/api/member-balances?householdId=${household.id}`)
      const balancesData = balancesResponse.ok ? await balancesResponse.json() : []

      setContributions(contributionsData)
      setMembers(membersData)
      setMemberBalances(balancesData)

      console.log("Contribution Tracker: Member balances fetched:", balancesData)

      // Check if current user is admin
      const currentMember = membersData.find((m: any) => m.user_id === user.id)
      setIsAdmin(currentMember?.role === "admin")
    } catch (error) {
      console.error("Contribution Tracker: Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to fetch data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const addContribution = async (formData: FormData) => {
    const userId = formData.get("userId") as string
    const amount = Number.parseFloat(formData.get("amount") as string)
    const description = formData.get("description") as string
    const contributionDate = formData.get("contributionDate") as string

    try {
      console.log("Recording contribution:", { userId, amount, description, contributionDate })

      const response = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          userId,
          amount,
          description,
          contributionDate,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("Contribution recorded successfully:", result)

        let successMessage = "Contribution recorded successfully!"
        if (result.paidSplits && result.paidSplits.length > 0) {
          successMessage += ` Automatically paid ${result.paidSplits.length} expense split(s).`
        }

        toast({
          title: "Success",
          description: successMessage,
        })
        setDialogOpen(false)

        // Add debug info to console
        console.log("Debug info:", result.debug)

        // Trigger refresh for all components
        triggerRefresh()

        // Force a second refresh after a short delay to ensure data consistency
        setTimeout(() => {
          console.log("Triggering delayed refresh...")
          triggerRefresh()
        }, 1000)
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to record contribution")
      }
    } catch (error) {
      console.error("Error recording contribution:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to record contribution",
        variant: "destructive",
      })
    }
  }

  const testUpdateSplit = async () => {
    try {
      // Get the first unpaid split ID from debug data
      const debugResponse = await fetch(`/api/debug-contribution?householdId=${household.id}`)
      const debugData = await debugResponse.json()

      const unpaidSplit = debugData.splits.find((split: any) => !split.paid)
      if (!unpaidSplit) {
        toast({
          title: "No unpaid splits",
          description: "No unpaid splits found to test",
          variant: "destructive",
        })
        return
      }

      console.log("Testing UPDATE on split:", unpaidSplit.id)

      const response = await fetch("/api/test-update-split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          splitId: unpaidSplit.id,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("Test update result:", result)

        toast({
          title: "Test Complete",
          description: `Split ${unpaidSplit.id} update test completed. Check console for details.`,
        })

        // Refresh data to see if the update worked
        triggerRefresh()
      } else {
        const error = await response.json()
        throw new Error(error.error || "Test failed")
      }
    } catch (error) {
      console.error("Test update error:", error)
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Test failed",
        variant: "destructive",
      })
    }
  }

  const getTotalContributions = (): number => {
    return memberBalances.reduce((total, member) => total + member.totalContributions, 0)
  }

  const getTotalPendingAmount = (): number => {
    return memberBalances.reduce((total, member) => total + member.totalUnpaidSplits, 0)
  }

  const getTotalExpenses = (): number => {
    return memberBalances.reduce((total, member) => total + member.totalPaidExpenses, 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Contribution Tracker</h2>
          <p className="text-muted-foreground">Track member payments and automatically settle expense splits</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          {isAdmin ? (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Record Contribution
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Record New Contribution</DialogTitle>
                  <DialogDescription>
                    Record a payment made by a household member. This will automatically pay off their oldest unpaid
                    expense splits.
                  </DialogDescription>
                </DialogHeader>
                <form action={addContribution}>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="userId">Member</Label>
                        <Select name="userId" required>
                          <SelectTrigger>
                            <SelectValue placeholder="Select member" />
                          </SelectTrigger>
                          <SelectContent>
                            {members.map((member) => {
                              const balance = memberBalances.find((b) => b.id === member.user_id)
                              return (
                                <SelectItem key={member.user_id} value={member.user_id}>
                                  {member.user?.name || member.user?.email}
                                  {balance && balance.totalUnpaidSplits > 0 && (
                                    <span className="text-orange-600 ml-2">
                                      (owes ${balance.totalUnpaidSplits.toFixed(2)})
                                    </span>
                                  )}
                                </SelectItem>
                              )
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="amount">Amount ($)</Label>
                        <Input
                          id="amount"
                          name="amount"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          min="0"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contributionDate">Date</Label>
                      <Input
                        id="contributionDate"
                        name="contributionDate"
                        type="date"
                        defaultValue={format(new Date(), "yyyy-MM-dd")}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="Payment for groceries, rent share, etc."
                      />
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg text-sm">
                      <p className="font-medium mb-1">💡 How it works:</p>
                      <ul className="text-muted-foreground space-y-1">
                        <li>• Contributions automatically pay off the member's oldest unpaid expense splits</li>
                        <li>• Any remaining amount is recorded as a general contribution</li>
                        <li>• This keeps expense tracking and contributions in sync</li>
                      </ul>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Record Contribution</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Shield className="h-4 w-4" />
              <span className="text-sm">Admin only</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contributions</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalContributions().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">All member contributions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">${getTotalPendingAmount().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Unpaid expense splits</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalExpenses().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total paid by all members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{members.length}</div>
            <p className="text-xs text-muted-foreground">Household members</p>
          </CardContent>
        </Card>
      </div>

      {/* Member Financial Status */}
      <Card>
        <CardHeader>
          <CardTitle>Member Financial Status</CardTitle>
          <CardDescription>Current balances and pending payments for each member</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {memberBalances.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">{member.name}</p>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Paid expenses: ${member.totalPaidExpenses.toFixed(2)}</p>
                    <p>Contributions: ${member.totalContributions.toFixed(2)}</p>
                    <p>Total owed: ${member.totalOwes.toFixed(2)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${member.netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    ${Math.abs(member.netBalance).toFixed(2)}
                  </div>
                  <p className="text-sm text-muted-foreground">{member.netBalance >= 0 ? "Owed" : "Owes"}</p>
                  {member.totalUnpaidSplits > 0 && (
                    <p className="text-xs text-orange-600 font-medium">
                      ${member.totalUnpaidSplits.toFixed(2)} pending
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Debug Section - Remove this in production */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">Debug Information</CardTitle>
          <CardDescription>Real-time data for debugging (remove in production)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p>
              <strong>Total Members:</strong> {members.length}
            </p>
            <p>
              <strong>Total Contributions:</strong> {contributions.length}
            </p>
            <p>
              <strong>Member Balances Count:</strong> {memberBalances.length}
            </p>
            <p>
              <strong>Refresh Trigger:</strong> {refreshTrigger}
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const response = await fetch(`/api/debug-contribution?householdId=${household.id}`)
                  const data = await response.json()
                  console.log("Debug data:", data)
                  alert("Check console for debug data")
                }}
              >
                Debug API Call
              </Button>
              {isAdmin && (
                <Button variant="outline" size="sm" onClick={testUpdateSplit}>
                  <Bug className="h-4 w-4 mr-2" />
                  Test UPDATE Split
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Contributions</CardTitle>
          <CardDescription>Latest recorded payments and their impact</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {contributions.slice(0, 10).map((contribution) => (
              <div key={contribution.id} className="border rounded-lg p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium">{contribution.user?.name || contribution.user?.email}</p>
                    {contribution.description && (
                      <p className="text-sm text-muted-foreground mt-1">{contribution.description}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">${contribution.amount.toFixed(2)}</div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(contribution.contribution_date), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {contributions.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                No contributions recorded yet. {isAdmin ? "Record the first contribution to get started!" : ""}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
