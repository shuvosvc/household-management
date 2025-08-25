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
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import type { Household } from "@/lib/types"
import { Plus, Home, Users, Mail, LogOut, UserIcon } from "lucide-react"
import { signOut } from "next-auth/react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useSession } from "next-auth/react"

interface HouseholdSelectorProps {
  onHouseholdSelect: (household: Household) => void
}

export function HouseholdSelector({ onHouseholdSelect }: HouseholdSelectorProps) {
  const [households, setHouseholds] = useState<Household[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [pendingInvitations, setPendingInvitations] = useState(0)
  const { toast } = useToast()
  const { data: session } = useSession()

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/auth" })
  }

  useEffect(() => {
    fetchHouseholds()
    fetchPendingInvitations()
  }, [])

  const fetchHouseholds = async () => {
    try {
      const response = await fetch("/api/households")
      if (response.ok) {
        const data = await response.json()
        setHouseholds(data)
      } else {
        throw new Error("Failed to fetch")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch households",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchPendingInvitations = async () => {
    try {
      const response = await fetch("/api/my-invitations")
      if (response.ok) {
        const data = await response.json()
        setPendingInvitations(data.length)
      }
    } catch (error) {
      // Silently fail - not critical
      console.log("Failed to fetch pending invitations:", error)
    }
  }

  const createHousehold = async (formData: FormData) => {
    const name = formData.get("name") as string

    try {
      const response = await fetch("/api/households", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Household created successfully!",
        })
        setCreateDialogOpen(false)
        fetchHouseholds()
      } else {
        throw new Error("Failed to create")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create household",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading households...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Select a Household</h1>
        <p className="text-muted-foreground">Choose a household to manage or create a new one</p>

        <div className="flex justify-end mb-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={session?.user?.image || "/placeholder.svg"}
                    alt={session?.user?.name || session?.user?.email || "User"}
                  />
                  <AvatarFallback>
                    {session?.user?.name
                      ? session.user.name.charAt(0).toUpperCase()
                      : session?.user?.email?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{session?.user?.name || "User"}</p>
                  <p className="text-xs leading-none text-muted-foreground">{session?.user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <UserIcon className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {pendingInvitations > 0 && (
          <div className="mt-4">
            <Button variant="outline" asChild className="relative bg-transparent">
              <a href="/invitations">
                <Mail className="mr-2 h-4 w-4" />
                View Pending Invitations
                <Badge variant="destructive" className="ml-2 px-1 py-0 text-xs">
                  {pendingInvitations}
                </Badge>
              </a>
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
        {households.map((household) => (
          <Card key={household.id} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-5 w-5" />
                {household.name}
              </CardTitle>
              <CardDescription>Created {new Date(household.created_at).toLocaleDateString()}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => onHouseholdSelect(household)} className="w-full">
                <Users className="mr-2 h-4 w-4" />
                Enter Household
              </Button>
            </CardContent>
          </Card>
        ))}

        <Card className="border-dashed border-2 border-muted-foreground/25">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-muted-foreground">
              <Plus className="h-5 w-5" />
              Create New
            </CardTitle>
            <CardDescription>Start a new household</CardDescription>
          </CardHeader>
          <CardContent>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full bg-transparent">
                  Create Household
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Household</DialogTitle>
                  <DialogDescription>Give your household a name to get started.</DialogDescription>
                </DialogHeader>
                <form action={createHousehold}>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Household Name</Label>
                      <Input id="name" name="name" placeholder="e.g., Smith Family Home" required />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit">Create Household</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
