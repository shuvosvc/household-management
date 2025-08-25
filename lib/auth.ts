import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { query, queryOne } from "./db"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
        action: { label: "Action", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const { email, password, name, action } = credentials

        if (action === "signup") {
          // Check if user already exists
          const existingUser = await queryOne("SELECT id FROM users WHERE email = ?", [email])

          if (existingUser) {
            throw new Error("User already exists")
          }

          // Hash password and create user
          const hashedPassword = await bcrypt.hash(password, 12)
          const userId = crypto.randomUUID()

          await query("INSERT INTO users (id, email, name, password) VALUES (?, ?, ?, ?)", [
            userId,
            email,
            name || null,
            hashedPassword,
          ])

          return {
            id: userId,
            email,
            name: name || null,
          }
        } else {
          // Sign in
          const user = await queryOne<{
            id: string
            email: string
            name: string | null
            password: string
          }>("SELECT id, email, name, password FROM users WHERE email = ?", [email])

          if (!user) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(password, user.password)
          if (!isPasswordValid) {
            return null
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          }
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
      }
      return session
    },
  },
  pages: {
    signIn: "/auth",
  },
}
