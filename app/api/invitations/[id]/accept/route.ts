import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { query, queryOne } from "@/lib/db"

interface RouteParams {
  params: {
    id: string
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    console.log("POST /api/invitations/[id]/accept - Starting with ID:", params.id)

    const session = await getServerSession(authOptions)
    if (!session?.user?.id || !session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log("User accepting invitation:", session.user.email)

    // Get invitation details
    const invitation = await queryOne(
      `
      SELECT * FROM invitations 
      WHERE id = ? AND status = 'pending'
    `,
      [params.id],
    )

    console.log("Invitation found:", invitation)

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found or already used" }, { status: 404 })
    }

    // Check if invitation has expired
    if (new Date(invitation.expires_at) < new Date()) {
      return NextResponse.json({ error: "Invitation has expired" }, { status: 400 })
    }

    // Check if user email matches invitation email
    if (session.user.email !== invitation.email) {
      return NextResponse.json({ error: "Email mismatch" }, { status: 400 })
    }

    // Check if user is already a member
    const existingMember = await queryOne(
      `
      SELECT id FROM household_members 
      WHERE household_id = ? AND user_id = ?
    `,
      [invitation.household_id, session.user.id],
    )

    if (existingMember) {
      return NextResponse.json({ error: "You are already a member of this household" }, { status: 400 })
    }

    console.log("Adding user to household")

    // Add user to household
    await query(
      `
      INSERT INTO household_members (household_id, user_id, role)
      VALUES (?, ?, 'member')
    `,
      [invitation.household_id, session.user.id],
    )

    // Update invitation status
    await query(
      `
      UPDATE invitations 
      SET status = 'accepted' 
      WHERE id = ?
    `,
      [params.id],
    )

    console.log("Invitation accepted successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("POST /api/invitations/[id]/accept error:", error)
    return NextResponse.json(
      {
        error: "Failed to accept invitation",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
