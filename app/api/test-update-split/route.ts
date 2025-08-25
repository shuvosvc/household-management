import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireAdmin } from "@/lib/auth-utils"

export async function POST(request: NextRequest) {
  try {
    const { householdId, splitId } = await request.json()

    if (!householdId || !splitId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is admin
    await requireAdmin(householdId)

    console.log("Testing UPDATE on split:", splitId)

    // Get the split before update
    const beforeUpdate = await query(`SELECT * FROM expense_splits WHERE id = ?`, [splitId])
    console.log("Before update:", beforeUpdate[0])

    // Try to update the split
    const updateResult = await query(`UPDATE expense_splits SET paid = TRUE, paid_at = NOW() WHERE id = ?`, [splitId])
    console.log("Update result:", updateResult)

    // Get the split after update
    const afterUpdate = await query(`SELECT * FROM expense_splits WHERE id = ?`, [splitId])
    console.log("After update:", afterUpdate[0])

    // Also check if the split exists and belongs to the household
    const splitInfo = await query(
      `
      SELECT es.*, e.household_id, e.title
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      WHERE es.id = ?
    `,
      [splitId],
    )
    console.log("Split info:", splitInfo[0])

    return NextResponse.json({
      success: true,
      before: beforeUpdate[0],
      after: afterUpdate[0],
      updateResult,
      splitInfo: splitInfo[0],
    })
  } catch (error) {
    console.error("Test update error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
