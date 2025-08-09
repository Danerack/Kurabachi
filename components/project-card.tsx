"use client"

import { cn } from "@/lib/utils"
import { Calendar, MoreHorizontal, Plus, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { updateTask } from "@/lib/database"
import type { ProjectWithTasks } from "@/components/projects-tab"

interface ProjectCardProps {
  project: ProjectWithTasks
  onUpdate: () => void
  onDelete: (projectId: string) => void
  onAddTask: () => void
}

export function ProjectCard({ project, onUpdate, onDelete, onAddTask }: ProjectCardProps) {
  const completedTasks = project.tasks.filter((task) => task.completed).length
  const totalTasks = project.tasks.length
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  const toggleTask = async (taskId: string, completed: boolean) => {
    try {
      await updateTask(taskId, { completed })
      onUpdate()
    } catch (error) {
      console.error("Error updating task:", error)
    }
  }

  const isOverdue = new Date(project.due_date) < new Date()
  const isCompleted = completedTasks === totalTasks && totalTasks > 0

  return (
    <Card
      className={cn(
        "transition-all hover:shadow-md",
        isCompleted && "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20",
        isOverdue && !isCompleted && "border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20",
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{project.name}</CardTitle>
            <CardDescription className="text-sm">{project.description}</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onAddTask}>
                <Plus className="mr-2 h-4 w-4" />
                Add Task
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(project.id)} className="text-red-600 dark:text-red-400">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Project
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Due {format(new Date(project.due_date), "MMM d, yyyy")}</span>
          {isOverdue && !isCompleted && (
            <Badge variant="destructive" className="text-xs">
              Overdue
            </Badge>
          )}
          {isCompleted && (
            <Badge variant="default" className="text-xs bg-green-600">
              Completed
            </Badge>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">
              {completedTasks}/{totalTasks} tasks
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-2">
          <h4 className="font-medium text-sm">Tasks</h4>
          {project.tasks.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No tasks yet. Add some tasks to get started.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {project.tasks.map((task) => (
                <div key={task.id} className="flex items-start gap-2 p-2 rounded-md hover:bg-muted/50">
                  <Checkbox
                    checked={task.completed}
                    onCheckedChange={(checked) => toggleTask(task.id, checked as boolean)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 space-y-1">
                    <p
                      className={cn(
                        "text-sm font-medium leading-tight",
                        task.completed && "line-through text-muted-foreground",
                      )}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-muted-foreground">Due: {format(new Date(task.deadline), "MMM d")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
