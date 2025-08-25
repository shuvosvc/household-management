import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { queryOne } from "@/lib/db"

export async function getUserRole(householdId: string): Promise<{ user: any; role: string | null }> {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }

  const member = await queryOne(
    `
    SELECT role FROM household_members 
    WHERE household_id = ? AND user_id = ?
  `,
    [householdId, session.user.id],
  )

  return {
    user: session.user,
    role: member?.role || null,
  }
}

export async function requireAdmin(householdId: string) {
  const { user, role } = await getUserRole(householdId)

  if (role !== "admin") {
    throw new Error("Admin access required")
  }

  return user
}

export async function requireMember(householdId: string) {
  const { user, role } = await getUserRole(householdId)

  if (!role) {
    throw new Error("Household member access required")
  }

  return user
}
