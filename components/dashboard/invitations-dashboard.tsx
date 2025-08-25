"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import type { User } from "@/lib/types"
import { Mail, CheckCircle, XCircle, Clock, Home } from "lucide-react"

interface InvitationDashboardProps {
  user: User
}

interface PendingInvitation {
  id: string
  household_id: string
  household_name: string
  invited_by_name: string
  invited_by_email: string
  created_at: string
  expires_at: string
}

export function InvitationsDashboard({ user }: InvitationDashboardProps) {
  const [invitations, setInvitations] = useState<PendingInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchInvitations()
  }, [])

  const fetchInvitations = async () => {
    try {
      const response = await fetch(`/api/my-invitations`)
      if (response.ok) {
        const data = await response.json()
        setInvitations(data)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch invitations",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAcceptInvitation = async (invitationId: string) => {
    setProcessing(invitationId)
    try {
      const response = await fetch(`/api/invitations/${invitationId}/accept`, {
        method: "POST",
      })

      if (response.ok) {
        toast({
          title: "Success!",
          description: "You've joined the household!",
        })
        fetchInvitations() // Refresh the list
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to accept invitation")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to accept invitation",
        variant: "destructive",
      })
    } finally {
      setProcessing(null)
    }
  }

  const handleDeclineInvitation = async (invitationId: string) => {
    setProcessing(invitationId)
    try {
      const response = await fetch(`/api/invitations/${invitationId}/decline`, {
        method: "POST",
      })

      if (response.ok) {
        toast({
          title: "Invitation Declined",
          description: "You have declined the invitation.",
        })
        fetchInvitations() // Refresh the list
      } else {
        throw new Error("Failed to decline invitation")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to decline invitation",
        variant: "destructive",
      })
    } finally {
      setProcessing(null)
    }
  }

  const isExpired = (expiresAt: string) => {
    return new Date(expiresAt) < new Date()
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
      <div>
        <h2 className="text-2xl font-bold">Pending Invitations</h2>
        <p className="text-muted-foreground">Household invitations waiting for your response</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Invitations</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invitations.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting your response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                invitations.filter((inv) => {
                  const daysUntilExpiry = Math.ceil(
                    (new Date(inv.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24),
                  )
                  return daysUntilExpiry <= 2 && daysUntilExpiry > 0
                }).length
              }
            </div>
            <p className="text-xs text-muted-foreground">Expire within 2 days</p>
          </CardContent>
        </Card>
      </div>

      {invitations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Pending Invitations</h3>
            <p className="text-muted-foreground text-center">
              You don't have any pending household invitations at the moment.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {invitations.map((invitation) => {
            const expired = isExpired(invitation.expires_at)
            const daysUntilExpiry = Math.ceil(
              (new Date(invitation.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24),
            )

            return (
              <Card key={invitation.id} className={expired ? "opacity-60" : ""}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-full">
                        <Home className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{invitation.household_name}</CardTitle>
                        <CardDescription>
                          Invited by {invitation.invited_by_name || invitation.invited_by_email}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {expired ? (
                        <Badge variant="destructive">Expired</Badge>
                      ) : daysUntilExpiry <= 2 ? (
                        <Badge variant="outline" className="border-orange-500 text-orange-600">
                          Expires in {daysUntilExpiry} day{daysUntilExpiry !== 1 ? "s" : ""}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Expires {new Date(invitation.expires_at).toLocaleDateString()}</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      <p>Invited on {new Date(invitation.created_at).toLocaleDateString()}</p>
                      <p>Expires on {new Date(invitation.expires_at).toLocaleDateString()}</p>
                    </div>

                    {!expired && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleAcceptInvitation(invitation.id)}
                          disabled={processing === invitation.id}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {processing === invitation.id ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              Accepting...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Accept
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={() => handleDeclineInvitation(invitation.id)}
                          disabled={processing === invitation.id}
                          variant="outline"
                          size="sm"
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
