"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import type { Household, User, Meal, HouseholdMember } from "@/lib/types"
import { Plus, Utensils, DollarSign, Zap, Shield, Users } from "lucide-react"
import { format } from "date-fns"
import { useRefresh } from "@/lib/refresh-context"

interface MealTrackerProps {
  user: User
  household: Household
}

export function MealTracker({ user, household }: MealTrackerProps) {
  const [meals, setMeals] = useState<Meal[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [isAdmin, setIsAdmin] = useState(false)
  const { toast } = useToast()
  const [participation, setParticipation] = useState<any[]>([])
  const { refreshTrigger, triggerRefresh } = useRefresh()
  const [members, setMembers] = useState<HouseholdMember[]>([])

  useEffect(() => {
    fetchMeals()
    checkAdminStatus()
    fetchParticipation()
  }, [selectedDate, refreshTrigger])

  const checkAdminStatus = async () => {
    try {
      const response = await fetch(`/api/household-members?householdId=${household.id}`)
      if (response.ok) {
        const members = await response.json()
        const currentMember = members.find((m: HouseholdMember) => m.user_id === user.id)
        setIsAdmin(currentMember?.role === "admin")
        setMembers(members)
      }
    } catch (error) {
      console.log("Failed to check admin status:", error)
    }
  }

  const fetchMeals = async () => {
    try {
      const response = await fetch(`/api/meals?householdId=${household.id}&date=${selectedDate}`)
      if (response.ok) {
        const data = await response.json()
        setMeals(
          data.map((meal: any) => ({
            ...meal,
            user: {
              id: meal.user_id,
              name: meal.user_name,
              email: meal.user_email,
            },
          })),
        )
      } else {
        throw new Error("Failed to fetch")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch meals",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchParticipation = async () => {
    try {
      const response = await fetch(`/api/meal-participation?householdId=${household.id}&date=${selectedDate}`)
      if (response.ok) {
        const data = await response.json()
        setParticipation(data)
      }
    } catch (error) {
      console.log("Failed to fetch participation:", error)
    }
  }

  const addMeal = async (formData: FormData) => {
    const mealType = formData.get("mealType") as string
    const description = formData.get("description") as string
    const calories = Number.parseInt(formData.get("calories") as string) || 0
    const cost = Number.parseFloat(formData.get("cost") as string) || 0

    try {
      const response = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          mealType,
          mealDate: selectedDate,
          description,
          calories,
          cost,
        }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Meal added successfully!",
        })
        setDialogOpen(false)
        triggerRefresh() // Use refresh context
        fetchMeals()
        fetchParticipation()
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to add meal")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add meal",
        variant: "destructive",
      })
    }
  }

  const getMealsByType = (type: string) => {
    return meals.filter((meal) => meal.meal_type === type)
  }

  const getTotalCalories = (): number => {
    return meals.reduce((total, meal) => {
      const calories = Number.parseInt(meal.calories?.toString() || "0")
      return total + (Number.isNaN(calories) ? 0 : calories)
    }, 0)
  }

  const getTotalCost = (): number => {
    return meals.reduce((total, meal) => {
      const cost = Number.parseFloat(meal.cost?.toString() || "0")
      return total + (Number.isNaN(cost) ? 0 : cost)
    }, 0)
  }

  const getParticipantCount = (mealType: string): number => {
    return participation.filter((p) => p.meal_type === mealType && p.participating).length || members.length
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Meal Tracker</h2>
          <p className="text-muted-foreground">Track daily meals and nutrition</p>
        </div>
        <div className="flex items-center gap-4">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto"
          />
          {isAdmin ? (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Meal
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Meal</DialogTitle>
                  <DialogDescription>
                    Record a meal for {format(new Date(selectedDate), "MMMM d, yyyy")}
                  </DialogDescription>
                </DialogHeader>
                <form action={addMeal}>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="mealType">Meal Type</Label>
                      <Select name="mealType" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Select meal type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="breakfast">Breakfast</SelectItem>
                          <SelectItem value="lunch">Lunch</SelectItem>
                          <SelectItem value="dinner">Dinner</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea id="description" name="description" placeholder="What did you eat?" required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="calories">Calories</Label>
                        <Input id="calories" name="calories" type="number" placeholder="0" min="0" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="cost">Cost ($)</Label>
                        <Input id="cost" name="cost" type="number" step="0.01" placeholder="0.00" min="0" />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Add Meal</Button>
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

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Calories</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getTotalCalories()}</div>
            <p className="text-xs text-muted-foreground">for {format(new Date(selectedDate), "MMM d")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalCost().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">for {format(new Date(selectedDate), "MMM d")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meals Logged</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{meals.length}</div>
            <p className="text-xs text-muted-foreground">for {format(new Date(selectedDate), "MMM d")}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {["breakfast", "lunch", "dinner"].map((mealType) => (
          <Card key={mealType}>
            <CardHeader>
              <CardTitle className="capitalize">{mealType}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {getMealsByType(mealType).map((meal) => (
                <div key={meal.id} className="border rounded-lg p-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{meal.user?.name || meal.user?.email}</p>
                      <p className="text-sm text-muted-foreground mt-1">{meal.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-sm">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3" />
                      {meal.calories} cal
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />${meal.cost.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {meal.participants_count || getParticipantCount(mealType)} participants
                    </span>
                    {meal.cost_per_person && (
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />${meal.cost_per_person.toFixed(2)} per person
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {getMealsByType(mealType).length === 0 && (
                <p className="text-center text-muted-foreground py-4">No {mealType} logged yet</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
