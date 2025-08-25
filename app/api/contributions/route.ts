import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { requireMember, requireAdmin } from "@/lib/auth-utils"

export async function GET(request: NextRequest) {
  try {
    console.log("GET /api/contributions - Starting")

    const { searchParams } = new URL(request.url)
    const householdId = searchParams.get("householdId")

    if (!householdId) {
      return NextResponse.json({ error: "Missing householdId" }, { status: 400 })
    }

    // Verify user is a member of the household
    await requireMember(householdId)

    console.log("Fetching contributions for household:", householdId)

    const contributions = await query(
      `
      SELECT c.id, c.household_id, c.user_id, c.amount, c.description, 
             c.contribution_date, c.created_at,
             u.name as user_name, u.email as user_email
      FROM contributions c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.household_id = ?
      ORDER BY c.contribution_date DESC, c.created_at DESC
    `,
      [householdId],
    )

    // Transform to match expected structure
    const transformedContributions = contributions.map((contribution: any) => ({
      id: contribution.id,
      household_id: contribution.household_id,
      user_id: contribution.user_id,
      amount: Number.parseFloat(contribution.amount?.toString() || "0"),
      description: contribution.description,
      contribution_date: contribution.contribution_date,
      created_at: contribution.created_at,
      user: {
        id: contribution.user_id,
        name: contribution.user_name,
        email: contribution.user_email,
      },
    }))

    console.log("Contributions found:", transformedContributions)
    return NextResponse.json(transformedContributions)
  } catch (error) {
    console.error("GET /api/contributions error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json(
      {
        error: "Failed to fetch contributions",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/contributions - Starting")

    const body = await request.json()
    console.log("Request body:", body)

    const { householdId, userId, amount, description, contributionDate } = body

    if (!householdId || !userId || !amount || !contributionDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is admin of the household
    await requireAdmin(householdId)

    const contributionAmount = Number.parseFloat(amount)
    console.log("Recording contribution amount:", contributionAmount, "for user:", userId)

    // 1. Record the contribution first
    await query(
      `
      INSERT INTO contributions (household_id, user_id, amount, description, contribution_date)
      VALUES (?, ?, ?, ?, ?)
    `,
      [householdId, userId, contributionAmount, description || null, contributionDate],
    )
    console.log("Contribution recorded in database")

    // 2. Get unpaid expense splits for this user, ordered by date (oldest first)
    const unpaidSplits = await query(
      `
      SELECT es.id, es.amount, e.expense_date, e.title, e.id as expense_id
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      WHERE es.user_id = ? AND e.household_id = ? AND es.paid = FALSE
      ORDER BY e.expense_date ASC, e.created_at ASC
    `,
      [userId, householdId],
    )

    console.log("Found unpaid splits:", unpaidSplits.length, unpaidSplits)

    // 3. Apply the contribution to unpaid splits
    let remainingAmount = contributionAmount
    const paidSplits = []

    for (const split of unpaidSplits) {
      if (remainingAmount <= 0) break

      const splitAmount = Number.parseFloat(split.amount?.toString() || "0")
      console.log(`Processing split: ${split.id}, amount: ${splitAmount}, remaining: ${remainingAmount}`)

      if (remainingAmount >= splitAmount) {
        // Fully pay this split
        const updateResult = await query(
          `
          UPDATE expense_splits 
          SET paid = TRUE, paid_at = NOW() 
          WHERE id = ?
        `,
          [split.id],
        )
        console.log(`Update result for split ${split.id}:`, updateResult)

        // Verify the update worked
        const verifyUpdate = await query(`SELECT id, paid, paid_at FROM expense_splits WHERE id = ?`, [split.id])
        console.log(`Verification for split ${split.id}:`, verifyUpdate)

        if (!verifyUpdate[0]?.paid) {
          throw new Error(`Failed to update split ${split.id} - verification failed`)
        }

        remainingAmount -= splitAmount
        paidSplits.push({
          id: split.id,
          amount: splitAmount,
          title: split.title,
          fullyPaid: true,
        })
        console.log(`Paid split ${split.id} fully, remaining: ${remainingAmount}`)
      } else {
        console.log(`Split ${split.id} requires partial payment (${remainingAmount} < ${splitAmount}), skipping`)
        break
      }
    }

    // 4. Final verification - check current state
    const finalUnpaidSplits = await query(
      `
      SELECT COUNT(*) as count, COALESCE(SUM(es.amount), 0) as total
      FROM expense_splits es
      JOIN expenses e ON es.expense_id = e.id
      WHERE es.user_id = ? AND e.household_id = ? AND es.paid = FALSE
    `,
      [userId, householdId],
    )
    console.log("Final unpaid splits for user:", finalUnpaidSplits[0])

    console.log("Contribution processing completed successfully")
    console.log("Paid splits:", paidSplits)
    console.log("Remaining amount:", remainingAmount)

    return NextResponse.json({
      success: true,
      paidSplits: paidSplits,
      remainingAmount: remainingAmount,
      debug: {
        contributionAmount,
        unpaidSplitsFound: unpaidSplits.length,
        splitsPaid: paidSplits.length,
        finalUnpaidCount: Number.parseInt(finalUnpaidSplits[0]?.count || "0"),
        finalUnpaidTotal: Number.parseFloat(finalUnpaidSplits[0]?.total || "0"),
      },
    })
  } catch (error) {
    console.error("POST /api/contributions error:", error)

    if (error instanceof Error && error.message.includes("required")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json(
      {
        error: "Failed to record contribution",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
