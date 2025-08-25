import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/household-members - Starting")

    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    console.log("Fetching members for household:", householdId)

    const members = await query(
      `
      SELECT hm.id, hm.household_id, hm.user_id, hm.role, hm.joined_at,
             u.name as user_name, u.email as user_email, u.image as user_image
      FROM household_members hm
      LEFT JOIN users u ON hm.user_id = u.id
      WHERE hm.household_id = ?
      ORDER BY hm.joined_at
    `,
      [householdId],
    )

    // Transform to match expected structure
    const transformedMembers = members.map((member: any) => ({
      id: member.id,
      household_id: member.household_id,
      user_id: member.user_id,
      role: member.role,
      joined_at: member.joined_at,
      user: {
        id: member.user_id,
        name: member.user_name,
        email: member.user_email,
        image: member.user_image,
      },
    }))

    console.log("Members found:", transformedMembers)
    return NextResponse.json(transformedMembers)
  } catch (error) {
    console.error("GET /api/household-members error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch members",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
