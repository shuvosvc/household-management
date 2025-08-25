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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import type { Household, User, HouseholdMember, Invitation } from "@/lib/types"
import { Plus, Mail, Crown, UserIcon, Clock, Copy, Check } from "lucide-react"

interface HouseholdMembersProps {
  user: User
  household: Household
}

export function HouseholdMembers({ user, household }: HouseholdMembersProps) {
  const [members, setMembers] = useState<HouseholdMember[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [copiedInvitation, setCopiedInvitation] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Fetch members
      const membersResponse = await fetch(`/api/household-members?householdId=${household.id}`)
      const membersData = membersResponse.ok ? await membersResponse.json() : []

      // Fetch pending invitations
      const invitationsResponse = await fetch(`/api/invitations?householdId=${household.id}`)
      const invitationsData = invitationsResponse.ok ? await invitationsResponse.json() : []

      setMembers(membersData)
      setInvitations(invitationsData)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch household data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const sendInvitation = async (formData: FormData) => {
    const email = formData.get("email") as string

    // Check if user is already a member
    const existingMember = members.find((m) => m.user?.email === email)
    if (existingMember) {
      toast({
        title: "Error",
        description: "This user is already a member of the household",
        variant: "destructive",
      })
      return
    }

    // Check if invitation already exists
    const existingInvitation = invitations.find((i) => i.email === email)
    if (existingInvitation) {
      toast({
        title: "Error",
        description: "An invitation has already been sent to this email",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: household.id,
          email,
        }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Invitation created! The user can now see it in their invitations dashboard.",
        })
        setInviteDialogOpen(false)
        fetchData()
      } else {
        throw new Error("Failed to send invitation")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send invitation",
        variant: "destructive",
      })
    }
  }

  const copyInvitationInfo = async (email: string) => {
    const invitationText = `You've been invited to join "${household.name}" household! 
    
Please sign in to Household Manager and check your invitations dashboard to accept this invitation.

If you don't have an account, you can create one with this email address: ${email}`

    try {
      await navigator.clipboard.writeText(invitationText)
      setCopiedInvitation(email)
      toast({
        title: "Copied!",
        description: "Invitation details copied to clipboard",
      })
      setTimeout(() => setCopiedInvitation(null), 2000)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      })
    }
  }

  const isAdmin = members.find((m) => m.user_id === user.id)?.role === "admin"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Household Members</h2>
          <p className="text-muted-foreground">Manage who has access to your household</p>
        </div>
        {isAdmin && (
          <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Invite Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite New Member</DialogTitle>
                <DialogDescription>
                  Create an invitation for someone to join your household. They'll see it in their invitations
                  dashboard.
                </DialogDescription>
              </DialogHeader>
              <form action={sendInvitation}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" name="email" type="email" placeholder="Enter email address" required />
                  </div>
                  <div className="bg-muted p-3 rounded-lg text-sm">
                    <p className="font-medium mb-1">How it works:</p>
                    <ul className="text-muted-foreground space-y-1">
                      <li>• The invitation will appear in their invitations dashboard</li>
                      <li>• They can accept or decline from within the app</li>
                      <li>• No email will be sent automatically</li>
                    </ul>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">Create Invitation</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <UserIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{members.length}</div>
            <p className="text-xs text-muted-foreground">Active household members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invites</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invitations.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting response</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Members</CardTitle>
          <CardDescription>People who have access to this household</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={member.user?.image || "/placeholder.svg"} />
                    <AvatarFallback>
                      {member.user?.name
                        ? member.user.name.charAt(0).toUpperCase()
                        : member.user?.email?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{member.user?.name || member.user?.email}</p>
                      {member.role === "admin" && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Crown className="h-3 w-3" />
                          Admin
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{member.user?.email}</p>
                    <p className="text-xs text-muted-foreground">
                      Joined {new Date(member.joined_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations</CardTitle>
            <CardDescription>Invitations waiting for response</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {invitations.map((invitation) => (
                <div key={invitation.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-muted rounded-full">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">{invitation.email}</p>
                      <p className="text-sm text-muted-foreground">
                        Invited {new Date(invitation.created_at).toLocaleDateString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Expires {new Date(invitation.expires_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Pending</Badge>
                    <Button variant="outline" size="sm" onClick={() => copyInvitationInfo(invitation.email)}>
                      {copiedInvitation === invitation.email ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
