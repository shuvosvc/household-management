import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"

interface RouteParams {
  params: {
    id: string
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    console.log("POST /api/invitations/[id]/decline - Starting with ID:", params.id)

    // Update invitation status to declined
    await query(
      `
      UPDATE invitations 
      SET status = 'declined' 
      WHERE id = ? AND status = 'pending'
    `,
      [params.id],
    )

    console.log("Invitation declined successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("POST /api/invitations/[id]/decline error:", error)
    return NextResponse.json(
      {
        error: "Failed to decline invitation",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
