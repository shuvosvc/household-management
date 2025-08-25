import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/invitations - Starting")

    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    console.log("Fetching invitations for household:", householdId)

    const invitations = await query(
      `
      SELECT i.id, i.household_id, i.email, i.created_at, i.expires_at, i.status
      FROM invitations i
      WHERE i.household_id = ? AND i.status = 'pending'
      ORDER BY i.created_at DESC
    `,
      [householdId],
    )

    console.log("Household invitations found:", invitations)
    return NextResponse.json(invitations || [])
  } catch (error) {
    console.error("GET /api/invitations error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch invitations",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/invitations - Starting")

    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    console.log("Request body:", body)

    const { householdId, email } = body

    if (!householdId || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const invitationId = crypto.randomUUID()
    console.log("Creating invitation with ID:", invitationId)

    await query(
      `
      INSERT INTO invitations (id, household_id, email, invited_by)
      VALUES (?, ?, ?, ?)
    `,
      [invitationId, householdId, email, session.user.id],
    )

    console.log("Invitation created successfully")
    return NextResponse.json({
      success: true,
      id: invitationId,
    })
  } catch (error) {
    console.error("POST /api/invitations error:", error)
    return NextResponse.json(
      {
        error: "Failed to create invitation",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
