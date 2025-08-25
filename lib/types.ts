export interface User {
  id: string
  email: string
  name?: string
  image?: string
}

export interface Household {
  id: string
  name: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface HouseholdMember {
  id: string
  household_id: string
  user_id: string
  role: "admin" | "member"
  joined_at: string
  user?: User
}

export interface Meal {
  id: string
  household_id: string
  user_id: string
  meal_type: "breakfast" | "lunch" | "dinner"
  meal_date: string
  description?: string
  calories: number
  cost: number
  created_at: string
  updated_at: string
  user?: User
}

export interface ExpenseCategory {
  id: string
  name: string
  color: string
  icon: string
}

export interface Expense {
  id: string
  household_id: string
  paid_by: string
  category_id: string
  title: string
  description?: string
  amount: number
  expense_date: string
  receipt_url?: string
  created_at: string
  updated_at: string
  category?: ExpenseCategory
  user?: User
  splits?: ExpenseSplit[]
}

export interface ExpenseSplit {
  id: string
  expense_id: string
  user_id: string
  amount: number
  paid: boolean
  paid_at?: string
  user?: User
}

export interface Contribution {
  id: string
  household_id: string
  user_id: string
  amount: number
  description?: string
  contribution_date: string
  created_at: string
  user?: User
}

export interface Invitation {
  id: string
  household_id: string
  email: string
  invited_by: string
  status: "pending" | "accepted" | "declined"
  expires_at: string
  created_at: string
  household?: Household
}
