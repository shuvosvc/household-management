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
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { useRefresh } from "@/lib/refresh-context"
import type { Household, User, HouseholdMember } from "@/lib/types"
import { Calendar, CheckCircle, XCircle, Edit } from "lucide-react"
import { format, addDays } from "date-fns"

interface MealParticipationProps {
  user: User
  household: Household
}

interface ParticipationRecord {
  id: string
  household_id: string
  user_id: string
  meal_date: string
  meal_type: "breakfast" | "lunch" | "dinner"
  participating: boolean
  reason?: string
  user_name?: string
  user_email?: string
}

export function MealParticipation({ user, household }: MealParticipationProps) {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [participation, setParticipation] = useState<ParticipationRecord[]>([])
  const [members, setMembers] = useState<HouseholdMember[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingParticipation, setEditingParticipation] = useState<{
    mealType: string
    participating: boolean
    reason: string
  } | null>(null)
  const { toast } = useToast()
  const { refreshTrigger, triggerRefresh } = useRefresh()

  useEffect(() => {
    fetchData()
  }, [selectedDate, refreshTrigger])

  const fetchData = async () => {
    try {
      // Fetch participation data
      const participationResponse = await fetch(
        `/api/meal-participation?householdId=${household.id}&date=${selectedDate}`,
      )
      const participationData = participationResponse.ok ? await participationResponse.json() : []

      // Fetch household members
      const membersResponse = await fetch(`/api/household-members?householdId=${household.id}`)
      const membersData = membersResponse.ok ? await membersResponse.json() : []

      setParticipation(participationData)
      setMembers(membersData)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch participation data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const updateParticipation = async (formData: FormData) => {
    if (!editingParticipation) return

    const participating = formData.get("participating") === "on"
    const reason = formData.get("reason") as string

    try {
      const response = await fetch("/api/meal-participation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          mealDate: selectedDate,
          mealType: editingParticipation.mealType,
          participating,
          reason,
        }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: `Meal participation updated for ${editingParticipation.mealType}`,
        })
        setDialogOpen(false)
        setEditingParticipation(null)
        triggerRefresh()
        fetchData()
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to update participation")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update participation",
        variant: "destructive",
      })
    }
  }

  const getMyParticipation = (mealType: string): ParticipationRecord | null => {
    return participation.find((p) => p.user_id === user.id && p.meal_type === mealType) || null
  }

  const getParticipantsByMeal = (mealType: string) => {
    return participation.filter((p) => p.meal_type === mealType && p.participating)
  }

  const getNonParticipantsByMeal = (mealType: string) => {
    return participation.filter((p) => p.meal_type === mealType && !p.participating)
  }

  const openEditDialog = (mealType: string) => {
    const existing = getMyParticipation(mealType)
    setEditingParticipation({
      mealType,
      participating: existing?.participating ?? true,
      reason: existing?.reason || "",
    })
    setDialogOpen(true)
  }

  const mealTypes = ["breakfast", "lunch", "dinner"]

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
          <h2 className="text-2xl font-bold">Meal Participation</h2>
          <p className="text-muted-foreground">Manage your meal participation and view household meal plans</p>
        </div>
        <div className="flex items-center gap-4">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto"
          />
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        {mealTypes.map((mealType) => {
          const participants = getParticipantsByMeal(mealType)
          const nonParticipants = getNonParticipantsByMeal(mealType)
          const myParticipation = getMyParticipation(mealType)

          return (
            <Card key={mealType}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium capitalize">{mealType}</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold">{participants.length}</div>
                    <p className="text-xs text-muted-foreground">participating</p>
                  </div>
                  <div className="text-right">
                    <div
                      className={`flex items-center gap-1 ${myParticipation?.participating !== false ? "text-green-600" : "text-red-600"}`}
                    >
                      {myParticipation?.participating !== false ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <span className="text-sm">
                        {myParticipation?.participating !== false ? "Joining" : "Not joining"}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-1 bg-transparent"
                      onClick={() => openEditDialog(mealType)}
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Detailed Participation View */}
      <div className="grid gap-6 md:grid-cols-3">
        {mealTypes.map((mealType) => {
          const participants = getParticipantsByMeal(mealType)
          const nonParticipants = getNonParticipantsByMeal(mealType)

          return (
            <Card key={mealType}>
              <CardHeader>
                <CardTitle className="capitalize">{mealType}</CardTitle>
                <CardDescription>{format(new Date(selectedDate), "MMMM d, yyyy")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Participants */}
                <div>
                  <h4 className="font-medium text-green-600 mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Participating ({participants.length})
                  </h4>
                  <div className="space-y-2">
                    {participants.map((p) => (
                      <div key={p.id} className="text-sm p-2 bg-green-50 rounded">
                        <p className="font-medium">{p.user_name || p.user_email}</p>
                        {p.reason && <p className="text-muted-foreground">{p.reason}</p>}
                      </div>
                    ))}
                    {participants.length === 0 && (
                      <p className="text-sm text-muted-foreground">No one participating yet</p>
                    )}
                  </div>
                </div>

                {/* Non-participants */}
                {nonParticipants.length > 0 && (
                  <div>
                    <h4 className="font-medium text-red-600 mb-2 flex items-center gap-2">
                      <XCircle className="h-4 w-4" />
                      Not Participating ({nonParticipants.length})
                    </h4>
                    <div className="space-y-2">
                      {nonParticipants.map((p) => (
                        <div key={p.id} className="text-sm p-2 bg-red-50 rounded">
                          <p className="font-medium">{p.user_name || p.user_email}</p>
                          {p.reason && <p className="text-muted-foreground">{p.reason}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Edit Participation Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {editingParticipation?.mealType} Participation</DialogTitle>
            <DialogDescription>
              Update your participation for {editingParticipation?.mealType} on{" "}
              {format(new Date(selectedDate), "MMMM d, yyyy")}
            </DialogDescription>
          </DialogHeader>
          <form action={updateParticipation}>
            <div className="space-y-4 py-4">
              <div className="flex items-center space-x-2">
                <Switch id="participating" name="participating" defaultChecked={editingParticipation?.participating} />
                <Label htmlFor="participating">I will participate in this meal</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason (optional)</Label>
                <Textarea
                  id="reason"
                  name="reason"
                  placeholder="e.g., Traveling, eating out, dietary restrictions..."
                  defaultValue={editingParticipation?.reason}
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-sm">
                <p className="font-medium mb-1">💡 How it affects costs:</p>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Meal costs are split only among participating members</li>
                  <li>• Your participation affects the cost per person calculation</li>
                  <li>• Changes apply to future meal cost calculations</li>
                </ul>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">Update Participation</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Future Days Quick Access */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Access - Upcoming Days</CardTitle>
          <CardDescription>Set participation for the next few days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 md:grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => {
              const date = addDays(new Date(), i)
              const dateStr = format(date, "yyyy-MM-dd")
              const isToday = dateStr === format(new Date(), "yyyy-MM-dd")
              const isSelected = dateStr === selectedDate

              return (
                <Button
                  key={dateStr}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  className={isToday ? "ring-2 ring-blue-500" : ""}
                  onClick={() => setSelectedDate(dateStr)}
                >
                  <div className="text-center">
                    <div className="text-xs">{format(date, "EEE")}</div>
                    <div className="font-medium">{format(date, "d")}</div>
                  </div>
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
