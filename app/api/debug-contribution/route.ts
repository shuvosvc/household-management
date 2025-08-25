import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")
    const userId = searchParams.get("userId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    await requireMember(householdId)

    // Get all expense splits for a user
    const allSplits = await query(
      `
      SELECT es.id, es.amount, es.paid, es.paid_at, e.title, e.expense_date, e.amount as expense_amount
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      WHERE e.household_id = ? ${userId ? "AND es.user_id = ?" : ""}
      ORDER BY e.expense_date DESC
    `,
      userId ? [householdId, userId] : [householdId],
    )

    // Get all contributions
    const contributions = await query(
      `
      SELECT c.*, u.name, u.email
      FROM contributions c
      JOIN users u ON c.user_id = u.id
      WHERE c.household_id = ? ${userId ? "AND c.user_id = ?" : ""}
      ORDER BY c.contribution_date DESC
    `,
      userId ? [householdId, userId] : [householdId],
    )

    // Calculate totals
    const totalSplits = allSplits.reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const paidSplits = allSplits.filter((split: any) => split.paid)
    const unpaidSplits = allSplits.filter((split: any) => !split.paid)
    const totalPaid = paidSplits.reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const totalUnpaid = unpaidSplits.reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const totalContributions = contributions.reduce(
      (sum: number, contrib: any) => sum + Number.parseFloat(contrib.amount),
      0,
    )

    return NextResponse.json({
      summary: {
        totalSplits,
        totalPaid,
        totalUnpaid,
        totalContributions,
        paidSplitsCount: paidSplits.length,
        unpaidSplitsCount: unpaidSplits.length,
      },
      splits: allSplits.map((split: any) => ({
        ...split,
        amount: Number.parseFloat(split.amount),
        expense_amount: Number.parseFloat(split.expense_amount),
      })),
      contributions: contributions.map((contrib: any) => ({
        ...contrib,
        amount: Number.parseFloat(contrib.amount),
      })),
    })
  } catch (error) {
    console.error("Debug contribution API error:", error)
    return NextResponse.json({ error: "Failed to fetch debug data" }, { status: 500 })
  }
}
