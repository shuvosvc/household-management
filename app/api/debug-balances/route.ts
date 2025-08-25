import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    // Get raw data for debugging
    const expenses = await query(
      `SELECT id, title, amount, paid_by, expense_date FROM expenses WHERE household_id = ? ORDER BY expense_date DESC`,
      [householdId],
    )

    const splits = await query(
      `
      SELECT es.*, e.title, e.amount as expense_amount, u.name, u.email
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      JOIN users u ON es.user_id = u.id
      WHERE e.household_id = ?
      ORDER BY e.expense_date DESC, es.paid ASC
    `,
      [householdId],
    )

    const contributions = await query(
      `
      SELECT c.*, u.name, u.email
      FROM contributions c
      JOIN users u ON c.user_id = u.id
      WHERE c.household_id = ?
      ORDER BY c.contribution_date DESC
    `,
      [householdId],
    )

    // Calculate totals
    const totalExpenseAmount = expenses.reduce((sum: number, exp: any) => sum + Number.parseFloat(exp.amount), 0)
    const totalSplitsAmount = splits.reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const totalUnpaidSplits = splits
      .filter((split: any) => !split.paid)
      .reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const totalPaidSplits = splits
      .filter((split: any) => split.paid)
      .reduce((sum: number, split: any) => sum + Number.parseFloat(split.amount), 0)
    const totalContributions = contributions.reduce(
      (sum: number, contrib: any) => sum + Number.parseFloat(contrib.amount),
      0,
    )

    return NextResponse.json({
      summary: {
        totalExpenseAmount,
        totalSplitsAmount,
        totalUnpaidSplits,
        totalPaidSplits,
        totalContributions,
        splitsPaidVsContributions: {
          paidSplits: totalPaidSplits,
          contributions: totalContributions,
          difference: totalContributions - totalPaidSplits,
        },
      },
      rawData: {
        expenses: expenses.map((exp: any) => ({
          ...exp,
          amount: Number.parseFloat(exp.amount),
        })),
        splits: splits.map((split: any) => ({
          ...split,
          amount: Number.parseFloat(split.amount),
          expense_amount: Number.parseFloat(split.expense_amount),
        })),
        contributions: contributions.map((contrib: any) => ({
          ...contrib,
          amount: Number.parseFloat(contrib.amount),
        })),
      },
    })
  } catch (error) {
    console.error("Debug balances API error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to fetch debug data" }, { status: 500 })
  }
}
