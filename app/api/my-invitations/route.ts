import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
  try {
    console.log("GET /api/my-invitations - Starting")

    const session = await getServerSession(authOptions)
    if (!session?.user?.id || !session?.user?.email) {
      console.log("No session or email found")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log("Fetching invitations for email:", session.user.email)

    const invitations = await query(
      `
      SELECT i.id, i.household_id, i.email, i.created_at, i.expires_at, i.status,
             h.name as household_name,
             u.name as invited_by_name, 
             u.email as invited_by_email
      FROM invitations i
      LEFT JOIN households h ON i.household_id = h.id
      LEFT JOIN users u ON i.invited_by = u.id
      WHERE i.email = ? AND i.status = 'pending' AND i.expires_at > NOW()
      ORDER BY i.created_at DESC
    `,
      [session.user.email],
    )

    console.log("Invitations found:", invitations)
    return NextResponse.json(invitations || [])
  } catch (error) {
    console.error("GET /api/my-invitations error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch invitations",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
