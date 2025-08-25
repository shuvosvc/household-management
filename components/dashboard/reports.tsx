"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, PieChart, Pie, Cell, Tooltip, Legend } from "recharts"
import { useToast } from "@/hooks/use-toast"
import type { Household, User } from "@/lib/types"
import { DollarSign, TrendingUp, Users, Calendar } from "lucide-react"

interface ReportsProps {
  user: User
  household: Household
}

interface MonthlyData {
  month: string
  meals: number
  expenses: number
  calories: number
}

interface CategoryData {
  name: string
  amount: number
  color: string
}

interface MemberContribution {
  name: string
  paid: number
  owes: number
}

export function Reports({ user, household }: ReportsProps) {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [categoryData, setCategoryData] = useState<CategoryData[]>([])
  const [memberContributions, setMemberContributions] = useState<MemberContribution[]>([])
  const [selectedPeriod, setSelectedPeriod] = useState("6")
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    fetchReportData()
  }, [selectedPeriod])

  const fetchReportData = async () => {
    try {
      // Fetch report data from API
      const response = await fetch(`/api/reports?householdId=${household.id}&period=${selectedPeriod}`)
      if (response.ok) {
        const data = await response.json()
        setMonthlyData(data.monthlyData || [])
        setCategoryData(data.categoryData || [])
        setMemberContributions(data.memberContributions || [])
      } else {
        throw new Error("Failed to fetch")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch report data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getTotalExpenses = (): number => {
    return monthlyData.reduce((total, data) => {
      const amount = Number.parseFloat(data.expenses?.toString() || "0")
      return total + (Number.isNaN(amount) ? 0 : amount)
    }, 0)
  }

  const getTotalMealCosts = (): number => {
    return monthlyData.reduce((total, data) => {
      const amount = Number.parseFloat(data.meals?.toString() || "0")
      return total + (Number.isNaN(amount) ? 0 : amount)
    }, 0)
  }

  const getTotalCalories = (): number => {
    return monthlyData.reduce((total, data) => {
      const amount = Number.parseInt(data.calories?.toString() || "0")
      return total + (Number.isNaN(amount) ? 0 : amount)
    }, 0)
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
          <h2 className="text-2xl font-bold">Reports & Analytics</h2>
          <p className="text-muted-foreground">Insights into your household spending and habits</p>
        </div>
        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">Last 3 months</SelectItem>
            <SelectItem value="6">Last 6 months</SelectItem>
            <SelectItem value="12">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalExpenses().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Last {selectedPeriod} months</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meal Costs</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalMealCosts().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Food expenses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Calories</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getTotalCalories().toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Calories tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Monthly</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(getTotalExpenses() / Number.parseInt(selectedPeriod)).toFixed(0)}
            </div>
            <p className="text-xs text-muted-foreground">Per month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Spending Trends</CardTitle>
            <CardDescription>Expenses and meal costs over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <BarChart
                width={500}
                height={300}
                data={monthlyData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="expenses" fill="#8884d8" name="Expenses" />
                <Bar dataKey="meals" fill="#82ca9d" name="Meals" />
              </BarChart>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
            <CardDescription>Breakdown of spending categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <PieChart width={500} height={300}>
                <Pie
                  data={categoryData}
                  cx={250}
                  cy={150}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="amount"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`$${value.toFixed(2)}`, "Amount"]} />
              </PieChart>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Member Contributions</CardTitle>
          <CardDescription>How much each member owes vs. has paid</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {memberContributions.map((member, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-sm text-muted-foreground">Balance: ${(member.paid - member.owes).toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm">
                    <span className="text-green-600">Paid: ${member.paid.toFixed(2)}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-orange-600">Owes: ${member.owes.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
            {memberContributions.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No contribution data available yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
