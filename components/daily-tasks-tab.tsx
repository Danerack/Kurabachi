"use client"

import { useState, useEffect, useMemo } from "react"
import { Plus, Calendar, AlertTriangle, DatabaseIcon, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { AddDailyTaskDialog } from "@/components/add-daily-task-dialog"
import { DailyTaskCard } from "@/components/daily-task-card"
import { DailyTaskSearch, type DailyTaskFilters } from "@/components/daily-task-search"
import { getDailyTasks, deleteDailyTask, cleanupAndResetDailyTasks, checkTableSchema } from "@/lib/daily-tasks-database"
import type { Database } from "@/lib/supabase"

type DailyTask = Database["public"]["Tables"]["daily_tasks"]["Row"]

export function DailyTasksTab() {
  const [tasks, setTasks] = useState<DailyTask[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tableSchema, setTableSchema] = useState<{
    exists: boolean
    hasBasicColumns: boolean
    hasSchedulingColumns: boolean
    error?: string
  } | null>(null)
  const [filters, setFilters] = useState<DailyTaskFilters>({
    search: "",
    status: [],
    priority: [],
  })

  const loadTasks = async () => {
    try {
      setLoading(true)
      setError(null)

      // Check table schema
      const schema = await checkTableSchema()
      setTableSchema(schema)

      if (!schema.exists) {
        setError("Daily tasks table not found. Please run the database setup scripts.")
        return
      }

      // Try to clean up and reset
      try {
        await cleanupAndResetDailyTasks()
      } catch (cleanupError: any) {
        console.warn("Cleanup failed:", cleanupError.message)
      }

      // Load today's tasks
      const tasksData = await getDailyTasks()
      setTasks(tasksData)
    } catch (error: any) {
      console.error("Error loading daily tasks:", error)
      setError(`Failed to load daily tasks: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTasks()
  }, [])

  // Filter tasks based on search and filters
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        const matchesSearch =
          task.title.toLowerCase().includes(searchLower) || task.description.toLowerCase().includes(searchLower)
        if (!matchesSearch) return false
      }

      // Status filter
      if (filters.status.length > 0) {
        const taskStatus = task.completed ? "completed" : "pending"
        if (!filters.status.includes(taskStatus)) return false
      }

      // Priority filter
      if (filters.priority.length > 0) {
        if (!filters.priority.includes(task.priority)) return false
      }

      return true
    })
  }, [tasks, filters])

  const handleTaskAdded = () => {
    loadTasks()
    setIsDialogOpen(false)
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteDailyTask(taskId)
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
    } catch (error: any) {
      console.error("Error deleting task:", error)
      setError(`Failed to delete task: ${error.message}`)
    }
  }

  const completedTasks = tasks.filter((task) => task.completed).length
  const totalTasks = tasks.length
  const recurringTasks = tasks.filter((task) => task.task_type === "recurring").length
  const scheduledTasks = tasks.filter((task) => task.task_type === "scheduled").length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center gap-2 text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading daily tasks...
        </div>
      </div>
    )
  }

  // Show database setup error
  if (!tableSchema?.exists) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Daily Tasks</h2>
            <p className="text-muted-foreground">
              Manage your daily tasks with one-time, recurring, and scheduled options.
            </p>
          </div>
        </div>

        <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertTitle className="text-red-800 dark:text-red-200">Table Not Found</AlertTitle>
          <AlertDescription className="text-red-700 dark:text-red-300">
            The daily_tasks table does not exist. Please run the database setup scripts.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DatabaseIcon className="h-5 w-5" />
              Database Setup Required
            </CardTitle>
            <CardDescription>Run these scripts in your Supabase SQL editor:</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-medium">1. Create Basic Tables</h4>
              <code className="block bg-muted p-2 rounded text-sm">scripts/001-create-tables.sql</code>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">2. Create Daily Tasks Table</h4>
              <code className="block bg-muted p-2 rounded text-sm">scripts/002-create-daily-tasks.sql</code>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">3. Add Scheduling Features (Optional)</h4>
              <code className="block bg-muted p-2 rounded text-sm">scripts/003-update-daily-tasks-scheduling.sql</code>
            </div>
            <div className="flex gap-2">
              <Button onClick={loadTasks} variant="outline" className="flex-1 bg-transparent">
                <RefreshCw className="mr-2 h-4 w-4" />
                Check Again
              </Button>
              <Button
                onClick={() => window.open("https://supabase.com/dashboard", "_blank")}
                variant="default"
                className="flex-1"
              >
                Open Supabase Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Daily Tasks</h2>
          <div className="flex items-center gap-2">
            <p className="text-muted-foreground">
              Manage your daily tasks. {tasks.length > 0 && `${tasks.length} tasks loaded.`}
            </p>
            {tableSchema?.hasBasicColumns && !tableSchema?.hasSchedulingColumns && (
              <Badge variant="secondary" className="text-xs">
                Basic Mode
              </Badge>
            )}
            {tableSchema?.hasSchedulingColumns && (
              <Badge variant="default" className="text-xs">
                Full Features
              </Badge>
            )}
          </div>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* Feature Status Alert */}
      {/* Progress Summary */}
      {totalTasks > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-lg">Today's Progress</CardTitle>
              </div>
              <div className="text-sm text-muted-foreground">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{completedTasks}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{totalTasks}</div>
                <div className="text-xs text-muted-foreground">Total</div>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search and Filters */}
      <DailyTaskSearch filters={filters} onFiltersChange={setFilters} />

      {/* Results Summary */}
      {tasks.length > 0 && (
        <div className="text-sm text-muted-foreground">
          Showing {filteredTasks.length} of {tasks.length} tasks
        </div>
      )}

      {tasks.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No daily tasks yet</CardTitle>
            <CardDescription>
              Create your first daily task{" "}
              {tableSchema?.hasSchedulingColumns
                ? "- choose from one-time, recurring, or scheduled options"
                : "- basic daily task functionality is available"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setIsDialogOpen(true)} variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Add Daily Task
            </Button>
          </CardContent>
        </Card>
      ) : filteredTasks.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No tasks match your filters</CardTitle>
            <CardDescription>Try adjusting your search criteria or clear the filters</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setFilters({ search: "", status: [], priority: [] })} variant="outline">
              Clear All Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <DailyTaskCard key={task.id} task={task} onUpdate={loadTasks} onDelete={handleDeleteTask} />
          ))}
        </div>
      )}

      <AddDailyTaskDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onTaskAdded={handleTaskAdded}
        hasSchedulingFeatures={tableSchema?.hasSchedulingColumns || false}
      />
    </div>
  )
}
