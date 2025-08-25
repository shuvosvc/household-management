import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")
    const period = searchParams.get("period") || "6"

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    const monthsAgo = Number.parseInt(period)
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - monthsAgo)
    const startDateStr = startDate.toISOString().split("T")[0]

    // Get meals data
    const mealsData = await query(
      `
      SELECT 
        DATE_FORMAT(meal_date, '%Y-%m') as month_key,
        SUM(cost) as total_cost,
        SUM(calories) as total_calories
      FROM meals 
      WHERE household_id = ? AND meal_date >= ?
      GROUP BY DATE_FORMAT(meal_date, '%Y-%m')
      ORDER BY month_key
    `,
      [householdId, startDateStr],
    )

    // Get expenses data
    const expensesData = await query(
      `
      SELECT 
        DATE_FORMAT(expense_date, '%Y-%m') as month_key,
        SUM(amount) as total_amount
      FROM expenses 
      WHERE household_id = ? AND expense_date >= ?
      GROUP BY DATE_FORMAT(expense_date, '%Y-%m')
      ORDER BY month_key
    `,
      [householdId, startDateStr],
    )

    // Get contributions data
    const contributionsData = await query(
      `
      SELECT 
        DATE_FORMAT(contribution_date, '%Y-%m') as month_key,
        SUM(amount) as total_amount
      FROM contributions 
      WHERE household_id = ? AND contribution_date >= ?
      GROUP BY DATE_FORMAT(contribution_date, '%Y-%m')
      ORDER BY month_key
    `,
      [householdId, startDateStr],
    )

    // Get category data
    const categoryData = await query(
      `
      SELECT 
        ec.name,
        ec.color,
        SUM(e.amount) as amount
      FROM expenses e
      LEFT JOIN expense_categories ec ON e.category_id = ec.id
      WHERE e.household_id = ? AND e.expense_date >= ?
      GROUP BY ec.id, ec.name, ec.color
      ORDER BY amount DESC
    `,
      [householdId, startDateStr],
    )

    // Get member financial summary using the same logic as member-balances
    const memberFinancials = await query(
      `
  SELECT 
    u.id,
    u.name,
    u.email,
    COALESCE(paid_expenses.total_paid, 0) as total_paid,
    COALESCE(all_splits.total_splits, 0) as total_owes,
    COALESCE(contributions.total_contributions, 0) as total_contributed
  FROM users u
  INNER JOIN household_members hm ON u.id = hm.user_id
  
  LEFT JOIN (
    SELECT paid_by, SUM(amount) as total_paid
    FROM expenses 
    WHERE household_id = ? AND expense_date >= ?
    GROUP BY paid_by
  ) paid_expenses ON paid_expenses.paid_by = u.id
  
  LEFT JOIN (
    SELECT es.user_id, SUM(es.amount) as total_splits
    FROM expense_splits es
    JOIN expenses e ON es.expense_id = e.id
    WHERE e.household_id = ? AND e.expense_date >= ?
    GROUP BY es.user_id
  ) all_splits ON all_splits.user_id = u.id
  
  LEFT JOIN (
    SELECT user_id, SUM(amount) as total_contributions
    FROM contributions 
    WHERE household_id = ? AND contribution_date >= ?
    GROUP BY user_id
  ) contributions ON contributions.user_id = u.id
  
  WHERE hm.household_id = ?
  ORDER BY u.name, u.email
`,
      [householdId, startDateStr, householdId, startDateStr, householdId, startDateStr, householdId],
    )

    // Process monthly data
    const monthlyMap = new Map()

    // Initialize months
    for (let i = 0; i < monthsAgo; i++) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthKey = date.toISOString().slice(0, 7) // YYYY-MM format
      const monthName = date.toLocaleDateString("en-US", { year: "numeric", month: "short" })
      monthlyMap.set(monthKey, {
        month: monthName,
        meals: 0,
        expenses: 0,
        contributions: 0,
        calories: 0,
      })
    }

    // Add meals data
    mealsData.forEach((meal: any) => {
      if (monthlyMap.has(meal.month_key)) {
        const data = monthlyMap.get(meal.month_key)
        data.meals = Number.parseFloat(meal.total_cost) || 0
        data.calories = Number.parseInt(meal.total_calories) || 0
      }
    })

    // Add expenses data
    expensesData.forEach((expense: any) => {
      if (monthlyMap.has(expense.month_key)) {
        const data = monthlyMap.get(expense.month_key)
        data.expenses = Number.parseFloat(expense.total_amount) || 0
      }
    })

    // Add contributions data
    contributionsData.forEach((contribution: any) => {
      if (monthlyMap.has(contribution.month_key)) {
        const data = monthlyMap.get(contribution.month_key)
        data.contributions = Number.parseFloat(contribution.total_amount) || 0
      }
    })

    const monthlyDataArray = Array.from(monthlyMap.values()).reverse()

    // Process member financials
    const processedMemberFinancials = memberFinancials.map((member: any) => ({
      name: member.name || member.email,
      total_paid: Number.parseFloat(member.total_paid) || 0,
      total_owes: Number.parseFloat(member.total_owes) || 0,
      total_contributed: Number.parseFloat(member.total_contributed) || 0,
      balance: (Number.parseFloat(member.total_contributed) || 0) - (Number.parseFloat(member.total_owes) || 0),
    }))

    return NextResponse.json({
      monthlyData: monthlyDataArray,
      categoryData: categoryData.map((cat: any) => ({
        name: cat.name || "Other",
        amount: Number.parseFloat(cat.amount) || 0,
        color: cat.color || "#6b7280",
      })),
      memberFinancials: processedMemberFinancials,
    })
  } catch (error) {
    console.error("Reports API error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json({ error: "Failed to fetch report data" }, { status: 500 })
  }
}
