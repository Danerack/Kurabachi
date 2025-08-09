"use client"

import { supabase } from "./supabase"
import { checkTableSchema } from "./daily-tasks-database"

export interface StatisticsData {
  projects: {
    total: number
    completed: number
    overdue: number
    active: number
  }
  tasks: {
    total: number
    completed: number
    overdue: number
    active: number
  }
  dailyTasks: {
    total: number
    completed: number
    missed: number
    active: number
  }
}

export interface TimeBasedStatistics {
  weekly: StatisticsData
  monthly: StatisticsData
  total: StatisticsData
}

// Get date ranges for statistics
function getDateRanges() {
  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - now.getDay()) // Start of current week (Sunday)
  weekStart.setHours(0, 0, 0, 0)

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1) // Start of current month

  return {
    weekStart: weekStart.toISOString(),
    monthStart: monthStart.toISOString(),
    now: now.toISOString(),
  }
}

// Get project statistics
async function getProjectStatistics(startDate?: string): Promise<StatisticsData["projects"]> {
  try {
    let query = supabase.from("projects").select("*")

    if (startDate) {
      query = query.gte("created_at", startDate)
    }

    const { data: projects, error } = await query

    if (error) throw error

    const now = new Date()
    const stats = {
      total: projects?.length || 0,
      completed: 0,
      overdue: 0,
      active: 0,
    }

    if (projects) {
      for (const project of projects) {
        const dueDate = new Date(project.due_date)
        const isOverdue = dueDate < now

        // Get tasks for this project to determine completion
        const { data: tasks } = await supabase.from("tasks").select("completed").eq("project_id", project.id)

        const totalTasks = tasks?.length || 0
        const completedTasks = tasks?.filter((task) => task.completed).length || 0
        const isProjectCompleted = totalTasks > 0 && completedTasks === totalTasks

        if (isProjectCompleted) {
          stats.completed++
        } else if (isOverdue) {
          stats.overdue++
        } else {
          stats.active++
        }
      }
    }

    return stats
  } catch (error) {
    console.error("Error fetching project statistics:", error)
    return { total: 0, completed: 0, overdue: 0, active: 0 }
  }
}

// Get task statistics
async function getTaskStatistics(startDate?: string): Promise<StatisticsData["tasks"]> {
  try {
    let query = supabase.from("tasks").select("*")

    if (startDate) {
      query = query.gte("created_at", startDate)
    }

    const { data: tasks, error } = await query

    if (error) throw error

    const now = new Date()
    const stats = {
      total: tasks?.length || 0,
      completed: 0,
      overdue: 0,
      active: 0,
    }

    if (tasks) {
      for (const task of tasks) {
        const deadline = new Date(task.deadline)
        const isOverdue = deadline < now && !task.completed

        if (task.completed) {
          stats.completed++
        } else if (isOverdue) {
          stats.overdue++
        } else {
          stats.active++
        }
      }
    }

    return stats
  } catch (error) {
    console.error("Error fetching task statistics:", error)
    return { total: 0, completed: 0, overdue: 0, active: 0 }
  }
}

// Get daily task statistics
async function getDailyTaskStatistics(startDate?: string): Promise<StatisticsData["dailyTasks"]> {
  try {
    // Check if daily tasks table exists
    const schema = await checkTableSchema()
    if (!schema.exists) {
      return { total: 0, completed: 0, missed: 0, active: 0 }
    }

    const selectColumns = schema.availableColumns.join(",")
    let query = supabase.from("daily_tasks").select(selectColumns)

    if (startDate) {
      query = query.gte("created_at", startDate)
    }

    // Only filter templates if the column exists
    if (schema.hasSchedulingColumns) {
      query = query.eq("is_template", false)
    }

    const { data: dailyTasks, error } = await query

    if (error) throw error

    const now = new Date()
    const today = now.toISOString().split("T")[0]

    const stats = {
      total: dailyTasks?.length || 0,
      completed: 0,
      missed: 0,
      active: 0,
    }

    if (dailyTasks) {
      for (const task of dailyTasks) {
        const taskDate = task.task_date
        const isPastDue = taskDate < today && !task.completed

        if (task.completed) {
          stats.completed++
        } else if (isPastDue) {
          stats.missed++
        } else {
          stats.active++
        }
      }
    }

    return stats
  } catch (error) {
    console.error("Error fetching daily task statistics:", error)
    return { total: 0, completed: 0, missed: 0, active: 0 }
  }
}

// Get comprehensive statistics for all time periods
export async function getComprehensiveStatistics(): Promise<TimeBasedStatistics> {
  const { weekStart, monthStart } = getDateRanges()

  try {
    // Get statistics for all time periods in parallel
    const [
      weeklyProjects,
      monthlyProjects,
      totalProjects,
      weeklyTasks,
      monthlyTasks,
      totalTasks,
      weeklyDailyTasks,
      monthlyDailyTasks,
      totalDailyTasks,
    ] = await Promise.all([
      // Projects
      getProjectStatistics(weekStart),
      getProjectStatistics(monthStart),
      getProjectStatistics(),
      // Tasks
      getTaskStatistics(weekStart),
      getTaskStatistics(monthStart),
      getTaskStatistics(),
      // Daily Tasks
      getDailyTaskStatistics(weekStart),
      getDailyTaskStatistics(monthStart),
      getDailyTaskStatistics(),
    ])

    return {
      weekly: {
        projects: weeklyProjects,
        tasks: weeklyTasks,
        dailyTasks: weeklyDailyTasks,
      },
      monthly: {
        projects: monthlyProjects,
        tasks: monthlyTasks,
        dailyTasks: monthlyDailyTasks,
      },
      total: {
        projects: totalProjects,
        tasks: totalTasks,
        dailyTasks: totalDailyTasks,
      },
    }
  } catch (error) {
    console.error("Error fetching comprehensive statistics:", error)
    // Return empty statistics on error
    const emptyStats: StatisticsData = {
      projects: { total: 0, completed: 0, overdue: 0, active: 0 },
      tasks: { total: 0, completed: 0, overdue: 0, active: 0 },
      dailyTasks: { total: 0, completed: 0, missed: 0, active: 0 },
    }
    return {
      weekly: emptyStats,
      monthly: emptyStats,
      total: emptyStats,
    }
  }
}

// Get productivity metrics
export async function getProductivityMetrics() {
  try {
    const stats = await getComprehensiveStatistics()

    const calculateCompletionRate = (completed: number, total: number) => {
      return total > 0 ? Math.round((completed / total) * 100) : 0
    }

    return {
      weekly: {
        projectCompletionRate: calculateCompletionRate(stats.weekly.projects.completed, stats.weekly.projects.total),
        taskCompletionRate: calculateCompletionRate(stats.weekly.tasks.completed, stats.weekly.tasks.total),
        dailyTaskCompletionRate: calculateCompletionRate(
          stats.weekly.dailyTasks.completed,
          stats.weekly.dailyTasks.total,
        ),
      },
      monthly: {
        projectCompletionRate: calculateCompletionRate(stats.monthly.projects.completed, stats.monthly.projects.total),
        taskCompletionRate: calculateCompletionRate(stats.monthly.tasks.completed, stats.monthly.tasks.total),
        dailyTaskCompletionRate: calculateCompletionRate(
          stats.monthly.dailyTasks.completed,
          stats.monthly.dailyTasks.total,
        ),
      },
      total: {
        projectCompletionRate: calculateCompletionRate(stats.total.projects.completed, stats.total.projects.total),
        taskCompletionRate: calculateCompletionRate(stats.total.tasks.completed, stats.total.tasks.total),
        dailyTaskCompletionRate: calculateCompletionRate(
          stats.total.dailyTasks.completed,
          stats.total.dailyTasks.total,
        ),
      },
    }
  } catch (error) {
    console.error("Error calculating productivity metrics:", error)
    return {
      weekly: { projectCompletionRate: 0, taskCompletionRate: 0, dailyTaskCompletionRate: 0 },
      monthly: { projectCompletionRate: 0, taskCompletionRate: 0, dailyTaskCompletionRate: 0 },
      total: { projectCompletionRate: 0, taskCompletionRate: 0, dailyTaskCompletionRate: 0 },
    }
  }
}
