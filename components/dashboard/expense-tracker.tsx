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
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { useRefresh } from "@/lib/refresh-context"
import type { Household, User, Expense, ExpenseCategory, HouseholdMember } from "@/lib/types"
import { Plus, Receipt, DollarSign, Calendar, Shield, AlertCircle, RefreshCw } from "lucide-react"
import { format } from "date-fns"

interface ExpenseTrackerProps {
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

export function ExpenseTracker({ user, household }: ExpenseTrackerProps) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [members, setMembers] = useState<HouseholdMember[]>([])
  const [memberBalances, setMemberBalances] = useState<MemberBalance[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const { toast } = useToast()
  const { refreshTrigger } = useRefresh()

  useEffect(() => {
    fetchData()
  }, [refreshTrigger]) // Add refreshTrigger as dependency

  const fetchData = async () => {
    try {
      console.log("Expense Tracker: Fetching data...")

      // Fetch expenses
      const expensesResponse = await fetch(`/api/expenses?householdId=${household.id}`)
      if (expensesResponse.ok) {
        const expensesData = await expensesResponse.json()
        setExpenses(expensesData)
        console.log("Expense Tracker: Expenses fetched:", expensesData.length)
      } else if (expensesResponse.status === 403) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to view expenses",
          variant: "destructive",
        })
        return
      }

      // Fetch member balances
      const balancesResponse = await fetch(`/api/member-balances?householdId=${household.id}`)
      if (balancesResponse.ok) {
        const balancesData = await balancesResponse.json()
        setMemberBalances(balancesData)
        console.log("Expense Tracker: Member balances fetched:", balancesData)
      }

      // Fetch categories
      const categoriesResponse = await fetch("/api/expense-categories")
      const categoriesData = categoriesResponse.ok ? await categoriesResponse.json() : []

      // Fetch household members
      const membersResponse = await fetch(`/api/household-members?householdId=${household.id}`)
      const membersData = membersResponse.ok ? await membersResponse.json() : []

      setCategories(categoriesData)
      setMembers(membersData)
      setSelectedMembers(membersData.map((m: any) => m.user_id))

      // Check if current user is admin
      const currentMember = membersData.find((m: any) => m.user_id === user.id)
      setIsAdmin(currentMember?.role === "admin")
    } catch (error) {
      console.error("Expense Tracker: Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to fetch data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const addExpense = async (formData: FormData) => {
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const amount = Number.parseFloat(formData.get("amount") as string)
    const categoryId = formData.get("categoryId") as string
    const expenseDate = formData.get("expenseDate") as string

    if (selectedMembers.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one member to split the expense",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          title,
          description,
          amount,
          categoryId,
          expenseDate,
          selectedMembers,
        }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Expense added successfully!",
        })
        setDialogOpen(false)
        fetchData()
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to add expense")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add expense",
        variant: "destructive",
      })
    }
  }

  const toggleMemberSelection = (memberId: string) => {
    setSelectedMembers((prev) => (prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]))
  }

  const getTotalExpenses = (): number => {
    return memberBalances.reduce((total, member) => total + member.totalPaidExpenses, 0)
  }

  const getMyBalance = (): MemberBalance | null => {
    return memberBalances.find((balance) => balance.id === user.id) || null
  }

  const getTotalPendingAmount = (): number => {
    return memberBalances.reduce((total, member) => total + member.totalUnpaidSplits, 0)
  }

  const myBalance = getMyBalance()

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
          <h2 className="text-2xl font-bold">Expense Tracker</h2>
          <p className="text-muted-foreground">Manage shared household expenses</p>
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
                  Add Expense
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Expense</DialogTitle>
                  <DialogDescription>Record a new shared expense for your household</DialogDescription>
                </DialogHeader>
                <form action={addExpense}>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" name="title" placeholder="e.g., Grocery shopping" required />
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

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="categoryId">Category</Label>
                        <Select name="categoryId" required>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="expenseDate">Date</Label>
                        <Input
                          id="expenseDate"
                          name="expenseDate"
                          type="date"
                          defaultValue={format(new Date(), "yyyy-MM-dd")}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="Additional details about the expense"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Split between members</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {members.map((member) => (
                          <div key={member.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={member.user_id}
                              checked={selectedMembers.includes(member.user_id)}
                              onCheckedChange={() => toggleMemberSelection(member.user_id)}
                            />
                            <Label htmlFor={member.user_id} className="text-sm">
                              {member.user?.name || member.user?.email}
                            </Label>
                          </div>
                        ))}
                      </div>
                      {selectedMembers.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                          Split between {selectedMembers.length} member(s)
                        </p>
                      )}
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={selectedMembers.length === 0}>
                      Add Expense
                    </Button>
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

      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalExpenses().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total paid by all members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">You Owe</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${myBalance?.totalUnpaidSplits.toFixed(2) || "0.00"}</div>
            <p className="text-xs text-muted-foreground">Pending payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">You Paid</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${myBalance?.totalPaidExpenses.toFixed(2) || "0.00"}</div>
            <p className="text-xs text-muted-foreground">Expenses you covered</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${(myBalance?.netBalance || 0) >= 0 ? "text-green-600" : "text-red-600"}`}
            >
              ${myBalance?.netBalance.toFixed(2) || "0.00"}
            </div>
            <p className="text-xs text-muted-foreground">
              {(myBalance?.netBalance || 0) >= 0 ? "You are owed" : "You owe"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pending</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">${getTotalPendingAmount().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">All unpaid splits</p>
          </CardContent>
        </Card>
      </div>

      {/* Member Balances Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Member Balances</CardTitle>
          <CardDescription>Current financial standing of all members</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {memberBalances.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Paid: ${member.totalPaidExpenses.toFixed(2)} | Contributed: ${member.totalContributions.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${member.netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    ${Math.abs(member.netBalance).toFixed(2)}
                  </div>
                  <p className="text-sm text-muted-foreground">{member.netBalance >= 0 ? "Owed" : "Owes"}</p>
                  {member.totalUnpaidSplits > 0 && (
                    <p className="text-xs text-orange-600">${member.totalUnpaidSplits.toFixed(2)} pending</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
          <CardDescription>Latest household expenses and their payment status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {expenses.map((expense) => (
              <div key={expense.id} className="border rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: expense.expense_categories?.color || "#6b7280" }}
                      />
                      <h4 className="font-medium">{expense.title}</h4>
                      <span className="text-sm text-muted-foreground">{expense.expense_categories?.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Paid by {expense.user?.name || expense.user?.email}
                    </p>
                    {expense.description && <p className="text-sm mt-1">{expense.description}</p>}
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">
                      ${Number.parseFloat(expense.amount?.toString() || "0").toFixed(2)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(expense.expense_date), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>

                {expense.expense_splits && expense.expense_splits.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-sm font-medium mb-2">Split between:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {expense.expense_splits.map((split) => (
                        <div key={split.id} className="flex items-center justify-between text-sm">
                          <span>{split.user?.name || split.user?.email}</span>
                          <span className={split.paid ? "text-green-600" : "text-orange-600"}>
                            ${Number.parseFloat(split.amount?.toString() || "0").toFixed(2)}{" "}
                            {split.paid ? "✓ Paid" : "Pending"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {expenses.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                No expenses recorded yet. {isAdmin ? "Add your first expense to get started!" : ""}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
