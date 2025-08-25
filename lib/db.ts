import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "household_manager",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
}

let pool: mysql.Pool | null = null

export function getDb() {
  if (!pool) {
    try {
      pool = mysql.createPool(dbConfig)
      console.log("Database pool created successfully")
    } catch (error) {
      console.error("Failed to create database pool:", error)
      throw error
    }
  }
  return pool
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  let connection: mysql.PoolConnection | null = null
  try {
    const db = getDb()
    connection = await db.getConnection()
    console.log("Executing query:", sql, "with params:", params)
    const [rows] = await connection.execute(sql, params)
    console.log("Query result:", rows)
    return rows as T[]
  } catch (error) {
    console.error("Database query error:", error)
    console.error("SQL:", sql)
    console.error("Params:", params)
    throw error
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  try {
    const results = await query<T>(sql, params)
    return results[0] || null
  } catch (error) {
    console.error("Database queryOne error:", error)
    throw error
  }
}
