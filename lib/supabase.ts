import { createClient } from "@supabase/supabase-js"

// Check if we're on the client side
const isClient = typeof window !== "undefined"

const supabaseUrl: string = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const supabaseAnonKey: string = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables")
}

// Singleton pattern for client-side Supabase client
let supabaseInstance: ReturnType<typeof createClient> | null = null

export function getSupabase() {
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey)
  }
  return supabaseInstance
}

export const supabase = getSupabase()

// Database types
export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string
          name: string
          description: string
          due_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description: string
          due_date: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          due_date?: string
          created_at?: string
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          project_id: string | null
          title: string
          description: string
          deadline: string
          completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id?: string | null
          title: string
          description: string
          deadline: string
          completed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string | null
          title?: string
          description?: string
          deadline?: string
          completed?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      daily_tasks: {
        Row: {
          id: string
          title: string
          description: string
          completed: boolean
          priority: "low" | "medium" | "high"
          created_at: string
          updated_at: string
          task_date: string
          task_type: "one-time" | "recurring" | "scheduled"
          recurrence_pattern: "daily" | "weekdays" | "weekends" | "weekly" | "monthly" | null
          scheduled_date: string | null
          is_template: boolean
          original_task_id: string | null
        }
        Insert: {
          id?: string
          title: string
          description: string
          completed?: boolean
          priority?: "low" | "medium" | "high"
          created_at?: string
          updated_at?: string
          task_date?: string
          task_type?: "one-time" | "recurring" | "scheduled"
          recurrence_pattern?: "daily" | "weekdays" | "weekends" | "weekly" | "monthly" | null
          scheduled_date?: string | null
          is_template?: boolean
          original_task_id?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string
          completed?: boolean
          priority?: "low" | "medium" | "high"
          created_at?: string
          updated_at?: string
          task_date?: string
          task_type?: "one-time" | "recurring" | "scheduled"
          recurrence_pattern?: "daily" | "weekdays" | "weekends" | "weekly" | "monthly" | null
          scheduled_date?: string | null
          is_template?: boolean
          original_task_id?: string | null
        }
      }
    }
  }
}
