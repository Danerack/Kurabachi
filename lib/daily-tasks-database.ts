"use client"

import { supabase } from "./supabase"
import type { Database } from "./supabase"

type DailyTask = Database["public"]["Tables"]["daily_tasks"]["Row"]
type DailyTaskInsert = Database["public"]["Tables"]["daily_tasks"]["Insert"]

// Basic columns that should always exist
const BASIC_COLUMNS = ["id", "title", "description", "completed", "priority", "created_at", "updated_at", "task_date"]

// Scheduling columns that may not exist
const SCHEDULING_COLUMNS = ["task_type", "recurrence_pattern", "scheduled_date", "is_template", "original_task_id"]

// Check which columns exist in the daily_tasks table
export async function checkTableSchema(): Promise<{
  exists: boolean
  hasBasicColumns: boolean
  hasSchedulingColumns: boolean
  availableColumns: string[]
  error?: string
}> {
  try {
    // First, try to query with basic columns only
    const { data: basicData, error: basicError } = await supabase
      .from("daily_tasks")
      .select(BASIC_COLUMNS.join(","))
      .limit(1)

    if (basicError) {
      const errorMessage = basicError.message.toLowerCase()
      if (
        errorMessage.includes("does not exist") ||
        errorMessage.includes("relation") ||
        errorMessage.includes("schema cache") ||
        errorMessage.includes("table") ||
        errorMessage.includes("not found")
      ) {
        return {
          exists: false,
          hasBasicColumns: false,
          hasSchedulingColumns: false,
          availableColumns: [],
          error: basicError.message,
        }
      }
      // Some other error, but table might exist
      return {
        exists: true,
        hasBasicColumns: false,
        hasSchedulingColumns: false,
        availableColumns: [],
        error: basicError.message,
      }
    }

    // Basic columns work, now test scheduling columns
    try {
      const { error: schedulingError } = await supabase
        .from("daily_tasks")
        .select(SCHEDULING_COLUMNS.join(","))
        .limit(1)

      if (schedulingError) {
        // Scheduling columns don't exist, but basic ones do
        return {
          exists: true,
          hasBasicColumns: true,
          hasSchedulingColumns: false,
          availableColumns: BASIC_COLUMNS,
        }
      }

      // All columns exist
      return {
        exists: true,
        hasBasicColumns: true,
        hasSchedulingColumns: true,
        availableColumns: [...BASIC_COLUMNS, ...SCHEDULING_COLUMNS],
      }
    } catch (schedulingError) {
      // Scheduling columns don't exist
      return {
        exists: true,
        hasBasicColumns: true,
        hasSchedulingColumns: false,
        availableColumns: BASIC_COLUMNS,
      }
    }
  } catch (error: any) {
    console.error("Error checking table schema:", error)
    return {
      exists: false,
      hasBasicColumns: false,
      hasSchedulingColumns: false,
      availableColumns: [],
      error: error.message,
    }
  }
}

// Check if daily_tasks table exists (simplified version for backward compatibility)
export async function checkDailyTasksTableExists(): Promise<{ exists: boolean; error?: string }> {
  const schema = await checkTableSchema()
  return { exists: schema.exists, error: schema.error }
}

// Daily task operations with better error handling and column detection
export async function createDailyTask(task: any): Promise<DailyTask> {
  try {
    // Check what columns are available
    const schema = await checkTableSchema()

    if (!schema.exists) {
      throw new Error("Daily tasks table does not exist. Please run the database setup scripts.")
    }

    // Prepare basic task data that should always work
    const basicTaskData: any = {
      title: task.title,
      description: task.description,
      completed: task.completed || false,
      priority: task.priority || "medium",
      task_date: task.task_date || new Date().toISOString().split("T")[0],
    }

    // Only add scheduling columns if they exist
    if (schema.hasSchedulingColumns) {
      if (task.task_type) basicTaskData.task_type = task.task_type
      if (task.recurrence_pattern) basicTaskData.recurrence_pattern = task.recurrence_pattern
      if (task.scheduled_date) basicTaskData.scheduled_date = task.scheduled_date
      if (task.is_template !== undefined) basicTaskData.is_template = task.is_template
      if (task.original_task_id) basicTaskData.original_task_id = task.original_task_id
    }

    // Select only available columns for the response
    const selectColumns = schema.availableColumns.join(",")
    const { data, error } = await supabase.from("daily_tasks").insert(basicTaskData).select(selectColumns).single()

    if (error) {
      throw new Error(`Failed to create task: ${error.message}`)
    }

    // Add default values for missing columns in the returned data
    const result = { ...data }
    if (!schema.hasSchedulingColumns) {
      result.task_type = "one-time"
      result.recurrence_pattern = null
      result.scheduled_date = null
      result.is_template = false
      result.original_task_id = null
    }

    return result
  } catch (error: any) {
    console.error("Create daily task error:", error)
    throw error
  }
}

export async function getDailyTasks(date?: string): Promise<DailyTask[]> {
  try {
    const targetDate = date || new Date().toISOString().split("T")[0]
    const schema = await checkTableSchema()

    if (!schema.exists) {
      throw new Error("Daily tasks table does not exist.")
    }

    // Build query with only available columns
    const selectColumns = schema.availableColumns.join(",")
    let query = supabase.from("daily_tasks").select(selectColumns).eq("task_date", targetDate)

    // Only filter by is_template if the column exists
    if (schema.hasSchedulingColumns) {
      query = query.eq("is_template", false)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) {
      throw new Error(`Failed to load tasks: ${error.message}`)
    }

    // Add default values for missing columns
    const tasks = (data || []).map((task: any) => {
      if (!schema.hasSchedulingColumns) {
        return {
          ...task,
          task_type: "one-time",
          recurrence_pattern: null,
          scheduled_date: null,
          is_template: false,
          original_task_id: null,
        }
      }
      return task
    })

    return tasks
  } catch (error: any) {
    console.error("Get daily tasks error:", error)
    throw error
  }
}

export async function updateDailyTask(id: string, updates: Partial<DailyTask>): Promise<DailyTask> {
  try {
    const schema = await checkTableSchema()

    if (!schema.exists) {
      throw new Error("Daily tasks table does not exist.")
    }

    // Filter updates to only include available columns
    const safeUpdates: any = {}

    // Basic columns
    if (updates.title !== undefined) safeUpdates.title = updates.title
    if (updates.description !== undefined) safeUpdates.description = updates.description
    if (updates.completed !== undefined) safeUpdates.completed = updates.completed
    if (updates.priority !== undefined) safeUpdates.priority = updates.priority
    if (updates.task_date !== undefined) safeUpdates.task_date = updates.task_date

    // Only include scheduling fields if columns exist
    if (schema.hasSchedulingColumns) {
      if (updates.task_type !== undefined) safeUpdates.task_type = updates.task_type
      if (updates.recurrence_pattern !== undefined) safeUpdates.recurrence_pattern = updates.recurrence_pattern
      if (updates.scheduled_date !== undefined) safeUpdates.scheduled_date = updates.scheduled_date
      if (updates.is_template !== undefined) safeUpdates.is_template = updates.is_template
      if (updates.original_task_id !== undefined) safeUpdates.original_task_id = updates.original_task_id
    }

    const selectColumns = schema.availableColumns.join(",")
    const { data, error } = await supabase
      .from("daily_tasks")
      .update(safeUpdates)
      .eq("id", id)
      .select(selectColumns)
      .single()

    if (error) {
      throw new Error(`Failed to update task: ${error.message}`)
    }

    // Add default values for missing columns
    const result = { ...data }
    if (!schema.hasSchedulingColumns) {
      result.task_type = "one-time"
      result.recurrence_pattern = null
      result.scheduled_date = null
      result.is_template = false
      result.original_task_id = null
    }

    return result
  } catch (error: any) {
    console.error("Update daily task error:", error)
    throw error
  }
}

export async function deleteDailyTask(id: string): Promise<void> {
  try {
    const { error } = await supabase.from("daily_tasks").delete().eq("id", id)

    if (error) {
      throw new Error(`Failed to delete task: ${error.message}`)
    }
  } catch (error: any) {
    console.error("Delete daily task error:", error)
    throw error
  }
}

export async function cleanupAndResetDailyTasks(): Promise<void> {
  try {
    const schema = await checkTableSchema()

    if (!schema.hasSchedulingColumns) {
      // Basic cleanup for tables without scheduling features
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split("T")[0]

      await supabase.from("daily_tasks").delete().lt("task_date", yesterdayStr)
      return
    }

    // Try to call the database functions if they exist
    try {
      const { error } = await supabase.rpc("cleanup_and_reset_daily_tasks")
      if (error && !error.message.includes("does not exist")) {
        console.warn("Cleanup function error:", error.message)
      }
    } catch (error: any) {
      console.warn("Cleanup function not available:", error.message)
    }

    try {
      const { error: recurringError } = await supabase.rpc("create_recurring_task_instances")
      if (recurringError && !recurringError.message.includes("does not exist")) {
        console.warn("Recurring function error:", recurringError.message)
      }
    } catch (error: any) {
      console.warn("Recurring function not available:", error.message)
    }
  } catch (error: any) {
    console.warn("Cleanup functions not available:", error.message)
  }
}

// Get task templates (for managing recurring and scheduled tasks)
export async function getTaskTemplates(): Promise<DailyTask[]> {
  try {
    const schema = await checkTableSchema()

    if (!schema.hasSchedulingColumns) {
      return [] // No templates without scheduling columns
    }

    const selectColumns = schema.availableColumns.join(",")
    const { data, error } = await supabase
      .from("daily_tasks")
      .select(selectColumns)
      .eq("is_template", true)
      .order("created_at", { ascending: false })

    if (error) {
      throw new Error(`Failed to load templates: ${error.message}`)
    }
    return data || []
  } catch (error: any) {
    console.error("Get task templates error:", error)
    return []
  }
}

// Delete task template (for recurring/scheduled tasks)
export async function deleteTaskTemplate(id: string): Promise<void> {
  try {
    const schema = await checkTableSchema()

    if (schema.hasSchedulingColumns) {
      // Delete instances if the column exists
      await supabase.from("daily_tasks").delete().eq("original_task_id", id)
    }

    // Delete the template itself
    const { error } = await supabase.from("daily_tasks").delete().eq("id", id)

    if (error) {
      throw new Error(`Failed to delete template: ${error.message}`)
    }
  } catch (error: any) {
    console.error("Delete task template error:", error)
    throw error
  }
}
