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

    // Get comprehensive member financial data with proper joins
    const memberBalances = await query(
      `
  SELECT 
    u.id,
    u.name,
    u.email,
    -- Total amount they've paid for expenses (as the payer)
    COALESCE(paid_expenses.total_paid, 0) as total_paid_expenses,
    -- Total amount they owe from ALL expense splits (paid + unpaid)
    COALESCE(all_splits.total_splits, 0) as total_all_splits,
    -- Total amount they still owe (unpaid splits only)
    COALESCE(unpaid_splits.total_unpaid, 0) as total_unpaid_splits,
    -- Total amount they've already paid from splits
    COALESCE(paid_splits.total_paid_splits, 0) as total_paid_splits,
    -- Total contributions they've made
    COALESCE(contributions.total_contributions, 0) as total_contributions
  FROM users u
  INNER JOIN household_members hm ON u.id = hm.user_id
  
  -- Expenses they paid for
  LEFT JOIN (
    SELECT paid_by, SUM(amount) as total_paid
    FROM expenses 
    WHERE household_id = ?
    GROUP BY paid_by
  ) paid_expenses ON paid_expenses.paid_by = u.id
  
  -- All their expense splits
  LEFT JOIN (
    SELECT es.user_id, SUM(es.amount) as total_splits
    FROM expense_splits es
    JOIN expenses e ON es.expense_id = e.id
    WHERE e.household_id = ?
    GROUP BY es.user_id
  ) all_splits ON all_splits.user_id = u.id
  
  -- Their unpaid expense splits
  LEFT JOIN (
    SELECT es.user_id, SUM(es.amount) as total_unpaid
    FROM expense_splits es
    JOIN expenses e ON es.expense_id = e.id
    WHERE e.household_id = ? AND es.paid = FALSE
    GROUP BY es.user_id
  ) unpaid_splits ON unpaid_splits.user_id = u.id
  
  -- Their paid expense splits
  LEFT JOIN (
    SELECT es.user_id, SUM(es.amount) as total_paid_splits
    FROM expense_splits es
    JOIN expenses e ON es.expense_id = e.id
    WHERE e.household_id = ? AND es.paid = TRUE
    GROUP BY es.user_id
  ) paid_splits ON paid_splits.user_id = u.id
  
  -- Their contributions
  LEFT JOIN (
    SELECT user_id, SUM(amount) as total_contributions
    FROM contributions 
    WHERE household_id = ?
    GROUP BY user_id
  ) contributions ON contributions.user_id = u.id
  
  WHERE hm.household_id = ?
  GROUP BY u.id, u.name, u.email
  ORDER BY u.name, u.email
`,
      [householdId, householdId, householdId, householdId, householdId, householdId],
    )

    const processedBalances = memberBalances.map((member: any) => {
      const totalPaidExpenses = Number.parseFloat(member.total_paid_expenses) || 0
      const totalUnpaidSplits = Number.parseFloat(member.total_unpaid_splits) || 0
      const totalPaidSplits = Number.parseFloat(member.total_paid_splits) || 0
      const totalContributions = Number.parseFloat(member.total_contributions) || 0
      const totalAllSplits = Number.parseFloat(member.total_all_splits) || 0

      // What they owe in total (paid + unpaid splits)
      const totalOwes = totalAllSplits

      // Their net balance: (what they paid + contributions) - what they owe
      const netBalance = totalPaidExpenses + totalContributions - totalOwes

      return {
        id: member.id,
        name: member.name || member.email,
        email: member.email,
        totalPaidExpenses,
        totalOwes,
        totalUnpaidSplits,
        totalPaidSplits,
        totalContributions,
        netBalance,
        status: netBalance >= 0 ? "owed" : "owes",
      }
    })

    return NextResponse.json(processedBalances)
  } catch (error) {
    console.error("Member balances API error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to fetch member balances" }, { status: 500 })
  }
}
