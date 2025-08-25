import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
  try {
    console.log("GET /api/households - Starting")

    const session = await getServerSession(authOptions)
    console.log("Session:", session?.user?.id)

    if (!session?.user?.id) {
      console.log("No session found")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log("Fetching households for user:", session.user.id)

    const households = await query(
      `
      SELECT h.id, h.name, h.created_by, h.created_at, h.updated_at, COUNT(hm.id) as member_count
      FROM households h
      INNER JOIN household_members hm ON h.id = hm.household_id
      WHERE hm.user_id = ?
      GROUP BY h.id, h.name, h.created_by, h.created_at, h.updated_at
      ORDER BY h.created_at DESC
    `,
      [session.user.id],
    )

    console.log("Households found:", households)
    return NextResponse.json(households)
  } catch (error) {
    console.error("GET /api/households error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch households",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/households - Starting")

    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    console.log("Request body:", body)

    const { name } = body
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const householdId = crypto.randomUUID()
    console.log("Creating household with ID:", householdId)

    // Create household
    await query("INSERT INTO households (id, name, created_by) VALUES (?, ?, ?)", [householdId, name, session.user.id])

    // Add creator as admin member
    await query("INSERT INTO household_members (household_id, user_id, role) VALUES (?, ?, 'admin')", [
      householdId,
      session.user.id,
    ])

    console.log("Household created successfully")
    return NextResponse.json({ id: householdId, name, created_by: session.user.id })
  } catch (error) {
    console.error("POST /api/households error:", error)
    return NextResponse.json(
      {
        error: "Failed to create household",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
