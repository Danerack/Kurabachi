"use client"

import { supabase } from "./supabase"
import { checkTableSchema } from "./daily-tasks-database"

export interface UpcomingItem {
  id: string
  title: string
  type: "project" | "task" | "daily-task"
  dueDate: string
  priority?: "low" | "medium" | "high"
  projectName?: string
  daysUntilDue: number
  isOverdue: boolean
  completed?: boolean
}

export interface DashboardStats {
  todayCompleted: {
    tasks: number
    projects: number
    dailyTasks: number
  }
  todayTotal: {
    tasks: number
    projects: number
    dailyTasks: number
  }
  remaining: {
    tasks: number
    projects: number
    activeDailyTasks: number
  }
  upcoming: UpcomingItem[]
  recentTasks: UpcomingItem[]
  recentProjects: UpcomingItem[]
  todayDailyTasks: UpcomingItem[]
}

// Get recent tasks (last 10 active tasks)
export async function getRecentTasks(): Promise<UpcomingItem[]> {
  try {
    const { data: tasks } = await supabase
      .from("tasks")
      .select("*, projects(name)")
      .eq("completed", false)
      .order("created_at", { ascending: false })
      .limit(10)

    if (!tasks) return []

    return tasks.map((task) => {
      const dueDate = new Date(task.deadline)
      const now = new Date()
      const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

      return {
        id: task.id,
        title: task.title,
        type: "task" as const,
        dueDate: task.deadline,
        projectName: task.projects?.name,
        daysUntilDue,
        isOverdue: dueDate < now,
        completed: task.completed,
      }
    })
  } catch (error) {
    console.error("Error fetching recent tasks:", error)
    return []
  }
}

// Get recent projects (last 10 active projects)
export async function getRecentProjects(): Promise<UpcomingItem[]> {
  try {
    const { data: projects } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10)

    if (!projects) return []

    const projectItems: UpcomingItem[] = []

    for (const project of projects) {
      const dueDate = new Date(project.due_date)
      const now = new Date()
      const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

      // Check if project is completed
      const { data: projectTasks } = await supabase.from("tasks").select("*").eq("project_id", project.id)
      const totalTasks = projectTasks?.length || 0
      const completedTasks = projectTasks?.filter((task) => task.completed).length || 0
      const isCompleted = totalTasks > 0 && completedTasks === totalTasks

      projectItems.push({
        id: project.id,
        title: project.name,
        type: "project" as const,
        dueDate: project.due_date,
        daysUntilDue,
        isOverdue: dueDate < now && !isCompleted,
        completed: isCompleted,
      })
    }

    return projectItems
  } catch (error) {
    console.error("Error fetching recent projects:", error)
    return []
  }
}

// Get today's daily tasks
export async function getTodayDailyTasks(): Promise<UpcomingItem[]> {
  try {
    const schema = await checkTableSchema()
    if (!schema.exists) return []

    const today = new Date().toISOString().split("T")[0]
    const selectColumns = schema.availableColumns.join(",")

    let query = supabase.from("daily_tasks").select(selectColumns).eq("task_date", today)

    if (schema.hasSchedulingColumns) {
      query = query.eq("is_template", false)
    }

    const { data: dailyTasks } = await query.order("created_at", { ascending: false })

    if (!dailyTasks) return []

    return dailyTasks.map((task) => ({
      id: task.id,
      title: task.title,
      type: "daily-task" as const,
      dueDate: task.task_date,
      priority: task.priority,
      daysUntilDue: 0,
      isOverdue: false,
      completed: task.completed,
    }))
  } catch (error) {
    console.error("Error fetching today's daily tasks:", error)
    return []
  }
}

// Get upcoming tasks and projects (next 7 days)
export async function getUpcomingItems(): Promise<UpcomingItem[]> {
  const items: UpcomingItem[] = []
  const now = new Date()
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  try {
    // Get upcoming projects
    const { data: projects } = await supabase
      .from("projects")
      .select("*")
      .gte("due_date", now.toISOString())
      .lte("due_date", nextWeek.toISOString())
      .order("due_date", { ascending: true })

    if (projects) {
      for (const project of projects) {
        const dueDate = new Date(project.due_date)
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

        items.push({
          id: project.id,
          title: project.name,
          type: "project",
          dueDate: project.due_date,
          daysUntilDue,
          isOverdue: dueDate < now,
        })
      }
    }

    // Get upcoming tasks
    const { data: tasks } = await supabase
      .from("tasks")
      .select("*, projects(name)")
      .eq("completed", false)
      .gte("deadline", now.toISOString())
      .lte("deadline", nextWeek.toISOString())
      .order("deadline", { ascending: true })

    if (tasks) {
      for (const task of tasks) {
        const dueDate = new Date(task.deadline)
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

        items.push({
          id: task.id,
          title: task.title,
          type: "task",
          dueDate: task.deadline,
          projectName: task.projects?.name,
          daysUntilDue,
          isOverdue: dueDate < now,
        })
      }
    }

    // Sort by due date
    return items.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  } catch (error) {
    console.error("Error fetching upcoming items:", error)
    return []
  }
}

// Get today's completion stats
export async function getTodayStats(): Promise<DashboardStats> {
  const now = new Date()
  const today = now.toISOString().split("T")[0]
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString()

  const stats: DashboardStats = {
    todayCompleted: { tasks: 0, projects: 0, dailyTasks: 0 },
    todayTotal: { tasks: 0, projects: 0, dailyTasks: 0 },
    remaining: { tasks: 0, projects: 0, activeDailyTasks: 0 },
    upcoming: [],
    recentTasks: [],
    recentProjects: [],
    todayDailyTasks: [],
  }

  try {
    // Get tasks completed today
    const { data: completedTasks } = await supabase
      .from("tasks")
      .select("*")
      .eq("completed", true)
      .gte("updated_at", todayStart)
      .lte("updated_at", todayEnd)

    stats.todayCompleted.tasks = completedTasks?.length || 0

    // Get total remaining tasks
    const { data: remainingTasks } = await supabase.from("tasks").select("*").eq("completed", false)
    stats.remaining.tasks = remainingTasks?.length || 0

    // Get projects completed today (all tasks completed)
    const { data: allProjects } = await supabase.from("projects").select("*")
    if (allProjects) {
      let completedProjectsToday = 0
      let totalActiveProjects = 0

      for (const project of allProjects) {
        const { data: projectTasks } = await supabase.from("tasks").select("*").eq("project_id", project.id)
        const totalTasks = projectTasks?.length || 0
        const completedTasksCount = projectTasks?.filter((task) => task.completed).length || 0

        const isProjectCompleted = totalTasks > 0 && completedTasksCount === totalTasks
        const wasCompletedToday = projectTasks?.some(
          (task) => task.completed && task.updated_at >= todayStart && task.updated_at <= todayEnd,
        )

        if (isProjectCompleted && wasCompletedToday) {
          completedProjectsToday++
        }

        if (!isProjectCompleted) {
          totalActiveProjects++
        }
      }

      stats.todayCompleted.projects = completedProjectsToday
      stats.remaining.projects = totalActiveProjects
    }

    // Get daily tasks stats
    const schema = await checkTableSchema()
    if (schema.exists) {
      const selectColumns = schema.availableColumns.join(",")
      let query = supabase.from("daily_tasks").select(selectColumns).eq("task_date", today)

      if (schema.hasSchedulingColumns) {
        query = query.eq("is_template", false)
      }

      const { data: todayDailyTasks } = await query

      if (todayDailyTasks) {
        stats.todayTotal.dailyTasks = todayDailyTasks.length
        stats.todayCompleted.dailyTasks = todayDailyTasks.filter((task) => task.completed).length
        stats.remaining.activeDailyTasks = todayDailyTasks.filter((task) => !task.completed).length
      }
    }

    // Get all the detailed data
    const [upcoming, recentTasks, recentProjects, todayDailyTasks] = await Promise.all([
      getUpcomingItems(),
      getRecentTasks(),
      getRecentProjects(),
      getTodayDailyTasks(),
    ])

    stats.upcoming = upcoming
    stats.recentTasks = recentTasks
    stats.recentProjects = recentProjects
    stats.todayDailyTasks = todayDailyTasks

    return stats
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return stats
  }
}

// Get overdue items
export async function getOverdueItems(): Promise<UpcomingItem[]> {
  const items: UpcomingItem[] = []
  const now = new Date()

  try {
    // Get overdue projects
    const { data: projects } = await supabase
      .from("projects")
      .select("*")
      .lt("due_date", now.toISOString())
      .order("due_date", { ascending: false })

    if (projects) {
      for (const project of projects) {
        // Check if project is actually incomplete
        const { data: projectTasks } = await supabase.from("tasks").select("*").eq("project_id", project.id)
        const totalTasks = projectTasks?.length || 0
        const completedTasks = projectTasks?.filter((task) => task.completed).length || 0
        const isCompleted = totalTasks > 0 && completedTasks === totalTasks

        if (!isCompleted) {
          const dueDate = new Date(project.due_date)
          const daysOverdue = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))

          items.push({
            id: project.id,
            title: project.name,
            type: "project",
            dueDate: project.due_date,
            daysUntilDue: -daysOverdue,
            isOverdue: true,
          })
        }
      }
    }

    // Get overdue tasks
    const { data: tasks } = await supabase
      .from("tasks")
      .select("*, projects(name)")
      .eq("completed", false)
      .lt("deadline", now.toISOString())
      .order("deadline", { ascending: false })

    if (tasks) {
      for (const task of tasks) {
        const dueDate = new Date(task.deadline)
        const daysOverdue = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))

        items.push({
          id: task.id,
          title: task.title,
          type: "task",
          dueDate: task.deadline,
          projectName: task.projects?.name,
          daysUntilDue: -daysOverdue,
          isOverdue: true,
        })
      }
    }

    return items.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
  } catch (error) {
    console.error("Error fetching overdue items:", error)
    return []
  }
}
