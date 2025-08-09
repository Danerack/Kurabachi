"use client"

import { cn } from "@/lib/utils"
import { MoreHorizontal, Trash2, Clock, AlertCircle, Circle, CheckCircle2, Repeat, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { updateDailyTask, deleteTaskTemplate } from "@/lib/daily-tasks-database"
import type { Database } from "@/lib/supabase"

type DailyTask = Database["public"]["Tables"]["daily_tasks"]["Row"]

interface DailyTaskCardProps {
  task: DailyTask
  onUpdate: () => void
  onDelete: (taskId: string) => void
}

const priorityConfig = {
  high: { color: "bg-red-500", label: "High", icon: AlertCircle },
  medium: { color: "bg-yellow-500", label: "Medium", icon: Circle },
  low: { color: "bg-green-500", label: "Low", icon: Circle },
}

const recurrenceLabels = {
  daily: "Daily",
  weekdays: "Weekdays",
  weekends: "Weekends",
  weekly: "Weekly",
  monthly: "Monthly",
}

export function DailyTaskCard({ task, onUpdate, onDelete }: DailyTaskCardProps) {
  const toggleCompleted = async () => {
    try {
      await updateDailyTask(task.id, { completed: !task.completed })
      onUpdate()
    } catch (error) {
      console.error("Error updating task:", error)
    }
  }

  const handleDelete = async () => {
    try {
      // Check if this is a recurring template (only if the fields exist)
      if (task.task_type === "recurring" && task.is_template) {
        // Delete the template and all instances
        await deleteTaskTemplate(task.id)
      } else {
        // Delete just this instance
        await onDelete(task.id)
      }
      onUpdate()
    } catch (error) {
      console.error("Error deleting task:", error)
    }
  }

  const priorityInfo = priorityConfig[task.priority]
  const PriorityIcon = priorityInfo.icon

  const getTaskTypeInfo = () => {
    // Default to basic task if task_type doesn't exist
    const taskType = task.task_type || "one-time"

    switch (taskType) {
      case "recurring":
        return {
          icon: Repeat,
          label: task.recurrence_pattern ? recurrenceLabels[task.recurrence_pattern] || "Recurring" : "Recurring",
          color: "bg-blue-500",
        }
      case "scheduled":
        return {
          icon: Calendar,
          label: "Scheduled",
          color: "bg-purple-500",
        }
      default:
        return {
          icon: Clock,
          label: "Today",
          color: "bg-gray-500",
        }
    }
  }

  const taskTypeInfo = getTaskTypeInfo()
  const TaskTypeIcon = taskTypeInfo.icon

  return (
    <Card className={cn("transition-all hover:shadow-md", task.completed && "opacity-75 bg-muted/30")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <Checkbox checked={task.completed} onCheckedChange={toggleCompleted} className="mt-1" />
            <div className="space-y-1 flex-1">
              <CardTitle
                className={cn("text-lg leading-tight", task.completed && "line-through text-muted-foreground")}
              >
                {task.title}
              </CardTitle>
              <CardDescription className={cn("text-sm", task.completed && "line-through")}>
                {task.description}
              </CardDescription>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleDelete} className="text-red-600 dark:text-red-400">
                <Trash2 className="mr-2 h-4 w-4" />
                {task.task_type === "recurring" && task.is_template ? "Delete Recurring Task" : "Delete Task"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2 ml-8 flex-wrap">
          <div className="flex items-center gap-1">
            <div className={cn("w-2 h-2 rounded-full", priorityInfo.color)} />
            <span className="text-xs text-muted-foreground">{priorityInfo.label} Priority</span>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <div className={cn("w-2 h-2 rounded-full", taskTypeInfo.color)} />
            <TaskTypeIcon className="h-3 w-3" />
            <span>{taskTypeInfo.label}</span>
          </div>

          {task.completed && (
            <Badge variant="secondary" className="text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Completed
            </Badge>
          )}

          {task.task_type === "recurring" && (
            <Badge variant="outline" className="text-xs">
              <Repeat className="h-3 w-3 mr-1" />
              Auto-repeats
            </Badge>
          )}
        </div>
      </CardHeader>
    </Card>
  )
}
