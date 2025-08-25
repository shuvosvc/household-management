import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")
    const date = searchParams.get("date")
    const userId = searchParams.get("userId")

    if (!householdId || !date) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    let participationQuery = `
      SELECT mp.*, u.name as user_name, u.email as user_email
      FROM meal_participation mp
      LEFT JOIN users u ON mp.user_id = u.id
      WHERE mp.household_id = ? AND mp.meal_date = ?
    `
    const queryParams = [householdId, date]

    if (userId) {
      participationQuery += ` AND mp.user_id = ?`
      queryParams.push(userId)
    }

    participationQuery += ` ORDER BY mp.meal_type, u.name`

    const participation = await query(participationQuery, queryParams)

    return NextResponse.json(participation)
  } catch (error) {
    console.error("GET /api/meal-participation error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to fetch meal participation" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { householdId, mealDate, mealType, participating, reason } = await request.json()

    if (!householdId || !mealDate || !mealType || participating === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is a member of the household
    const user = await requireMember(householdId)

    // Insert or update participation
    await query(
      `
      INSERT INTO meal_participation (household_id, user_id, meal_date, meal_type, participating, reason)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        participating = VALUES(participating),
        reason = VALUES(reason),
        updated_at = CURRENT_TIMESTAMP
    `,
      [householdId, user.id, mealDate, mealType, participating, reason || null],
    )

    // Recalculate meal costs if there's an existing meal
    await recalculateMealCosts(householdId, mealDate, mealType)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("POST /api/meal-participation error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to update meal participation" }, { status: 500 })
  }
}

// Helper function to recalculate meal costs based on participation
async function recalculateMealCosts(householdId: string, mealDate: string, mealType: string) {
  try {
    // Get the meal for this date/type
    const meals = await query(`SELECT id, cost FROM meals WHERE household_id = ? AND meal_date = ? AND meal_type = ?`, [
      householdId,
      mealDate,
      mealType,
    ])

    if (meals.length === 0) return

    const meal = meals[0]

    // Count participants for this meal
    const participantCount = await query(
      `
      SELECT COUNT(*) as count
      FROM meal_participation mp
      INNER JOIN household_members hm ON mp.user_id = hm.user_id
      WHERE mp.household_id = ? 
        AND mp.meal_date = ? 
        AND mp.meal_type = ? 
        AND mp.participating = TRUE
        AND hm.household_id = ?
    `,
      [householdId, mealDate, mealType, householdId],
    )

    const participants = Number.parseInt(participantCount[0]?.count || "0")
    const totalCost = Number.parseFloat(meal.cost || "0")
    const costPerPerson = participants > 0 ? totalCost / participants : 0

    // Update the meal with calculated values
    await query(
      `
      UPDATE meals 
      SET cost_per_person = ?, participants_count = ?
      WHERE id = ?
    `,
      [costPerPerson, participants, meal.id],
    )

    console.log(`Recalculated meal costs: ${participants} participants, $${costPerPerson.toFixed(2)} per person`)
  } catch (error) {
    console.error("Error recalculating meal costs:", error)
  }
}
