import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember, requireAdmin } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/meals - Starting")

    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")
    const date = searchParams.get("date")

    if (!householdId || !date) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    console.log("Fetching meals for household:", householdId, "date:", date)

    const meals = await query(
      `
  SELECT m.id, m.household_id, m.user_id, m.meal_type, m.meal_date, 
         m.description, m.calories, m.cost, m.cost_per_person, m.participants_count,
         m.created_at, m.updated_at,
         u.name as user_name, u.email as user_email
  FROM meals m
  LEFT JOIN users u ON m.user_id = u.id
  WHERE m.household_id = ? AND m.meal_date = ?
  ORDER BY m.meal_type, m.created_at
`,
      [householdId, date],
    )

    // Transform to match expected structure
    const transformedMeals = meals.map((meal: any) => ({
      id: meal.id,
      household_id: meal.household_id,
      user_id: meal.user_id,
      meal_type: meal.meal_type,
      meal_date: meal.meal_date,
      description: meal.description,
      calories: Number.parseInt(meal.calories?.toString() || "0"),
      cost: Number.parseFloat(meal.cost?.toString() || "0"),
      cost_per_person: Number.parseFloat(meal.cost_per_person?.toString() || "0"),
      participants_count: Number.parseInt(meal.participants_count?.toString() || "0"),
      created_at: meal.created_at,
      updated_at: meal.updated_at,
      user: {
        id: meal.user_id,
        name: meal.user_name,
        email: meal.user_email,
      },
    }))

    console.log("Meals found:", transformedMeals)
    return NextResponse.json(transformedMeals)
  } catch (error) {
    console.error("GET /api/meals error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json(
      {
        error: "Failed to fetch meals",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/meals - Starting")

    const body = await request.json()
    console.log("Request body:", body)

    const { householdId, mealType, mealDate, description, calories, cost } = body

    if (!householdId || !mealType || !mealDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is admin of the household
    const user = await requireAdmin(householdId)

    await query(
      `
  INSERT INTO meals (household_id, user_id, meal_type, meal_date, description, calories, cost)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`,
      [
        householdId,
        user.id,
        mealType,
        mealDate,
        description || null,
        Number.parseInt(calories?.toString() || "0"),
        Number.parseFloat(cost?.toString() || "0"),
      ],
    )

    // Calculate cost per person based on participation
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
    // If no participation records exist, assume all members participate
    const totalMembers = await query(`SELECT COUNT(*) as count FROM household_members WHERE household_id = ?`, [
      householdId,
    ])
    const actualParticipants = participants > 0 ? participants : Number.parseInt(totalMembers[0]?.count || "1")
    const totalCost = Number.parseFloat(cost?.toString() || "0")
    const costPerPerson = actualParticipants > 0 ? totalCost / actualParticipants : 0

    // Update the meal with calculated values
    await query(
      `
  UPDATE meals 
  SET cost_per_person = ?, participants_count = ?
  WHERE household_id = ? AND meal_date = ? AND meal_type = ? AND user_id = ?
`,
      [costPerPerson, actualParticipants, householdId, mealDate, mealType, user.id],
    )

    console.log("Meal created successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("POST /api/meals error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json(
      {
        error: "Failed to create meal",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
