import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember, requireAdmin } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    const expenses = await query(
      `
      SELECT e.*, 
             ec.name as category_name, ec.color as category_color, ec.icon as category_icon,
             u.name as user_name, u.email as user_email
      FROM expenses e
      LEFT JOIN expense_categories ec ON e.category_id = ec.id
      LEFT JOIN users u ON e.paid_by = u.id
      WHERE e.household_id = ?
      ORDER BY e.expense_date DESC, e.created_at DESC
    `,
      [householdId],
    )

    // Get splits for each expense and structure the response properly
    const processedExpenses = []
    for (const expense of expenses) {
      const splits = await query(
        `
        SELECT es.*, u.name as user_name, u.email as user_email
        FROM expense_splits es
        LEFT JOIN users u ON es.user_id = u.id
        WHERE es.expense_id = ?
      `,
        [expense.id],
      )

      processedExpenses.push({
        ...expense,
        expense_categories: {
          name: expense.category_name,
          color: expense.category_color,
          icon: expense.category_icon,
        },
        user: {
          name: expense.user_name,
          email: expense.user_email,
        },
        expense_splits: splits.map((split: any) => ({
          ...split,
          user: {
            name: split.user_name,
            email: split.user_email,
          },
        })),
      })
    }

    return NextResponse.json(processedExpenses)
  } catch (error) {
    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { householdId, title, description, amount, categoryId, expenseDate, selectedMembers } = await request.json()

    if (!householdId || !title || !amount || !expenseDate || !selectedMembers?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is admin of the household
    const user = await requireAdmin(householdId)

    const expenseId = crypto.randomUUID()

    // Create expense
    await query(
      `
      INSERT INTO expenses (id, household_id, paid_by, category_id, title, description, amount, expense_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [expenseId, householdId, user.id, categoryId, title, description, amount, expenseDate],
    )

    // Create expense splits
    const splitAmount = amount / selectedMembers.length
    for (const memberId of selectedMembers) {
      await query(
        `
        INSERT INTO expense_splits (expense_id, user_id, amount)
        VALUES (?, ?, ?)
      `,
        [expenseId, memberId, splitAmount],
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
  }
}
