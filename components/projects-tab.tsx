"use client"

import { useState, useEffect, useMemo } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AddProjectDialog } from "@/components/add-project-dialog"
import { AddTaskDialog } from "@/components/add-task-dialog"
import { ProjectCard } from "@/components/project-card"
import { ProjectSearch, type ProjectFilters } from "@/components/project-search"
import { getProjects, getTasksByProject, deleteProject as deleteProjectDb } from "@/lib/database"
import type { Database } from "@/lib/supabase"

type Project = Database["public"]["Tables"]["projects"]["Row"]
type Task = Database["public"]["Tables"]["tasks"]["Row"]

export interface ProjectWithTasks extends Project {
  tasks: Task[]
}

export function ProjectsTab() {
  const [projects, setProjects] = useState<ProjectWithTasks[]>([])
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false)
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProjectFilters>({
    search: "",
    status: [],
    dueDateFrom: undefined,
    dueDateTo: undefined,
  })

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError(null)
      const projectsData = await getProjects()

      // Load tasks for each project
      const projectsWithTasks = await Promise.all(
        projectsData.map(async (project) => {
          const tasks = await getTasksByProject(project.id)
          return { ...project, tasks }
        }),
      )

      setProjects(projectsWithTasks)
    } catch (error) {
      console.error("Error loading projects:", error)
      setError("Failed to load projects. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  // Filter projects based on search and filters
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        const matchesSearch =
          project.name.toLowerCase().includes(searchLower) || project.description.toLowerCase().includes(searchLower)
        if (!matchesSearch) return false
      }

      // Status filter
      if (filters.status.length > 0) {
        const completedTasks = project.tasks.filter((task) => task.completed).length
        const totalTasks = project.tasks.length
        const isCompleted = completedTasks === totalTasks && totalTasks > 0
        const isOverdue = new Date(project.due_date) < new Date() && !isCompleted
        const isUpcoming = new Date(project.due_date) > new Date()
        const isInProgress = totalTasks > 0 && completedTasks > 0 && !isCompleted

        const projectStatus = []
        if (isCompleted) projectStatus.push("completed")
        if (isOverdue) projectStatus.push("overdue")
        if (isUpcoming && !isInProgress && !isCompleted) projectStatus.push("upcoming")
        if (isInProgress) projectStatus.push("in-progress")

        const hasMatchingStatus = filters.status.some((status) => projectStatus.includes(status))
        if (!hasMatchingStatus) return false
      }

      // Due date filter
      if (filters.dueDateFrom || filters.dueDateTo) {
        const projectDueDate = new Date(project.due_date)
        if (filters.dueDateFrom && projectDueDate < filters.dueDateFrom) return false
        if (filters.dueDateTo && projectDueDate > filters.dueDateTo) return false
      }

      return true
    })
  }, [projects, filters])

  const handleProjectAdded = () => {
    loadProjects()
    setIsProjectDialogOpen(false)
  }

  const handleTaskAdded = () => {
    loadProjects()
    setIsTaskDialogOpen(false)
  }

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProjectDb(projectId)
      setProjects((prev) => prev.filter((p) => p.id !== projectId))
    } catch (error) {
      console.error("Error deleting project:", error)
      setError("Failed to delete project. Please try again.")
    }
  }

  const openAddTaskDialog = (projectId: string) => {
    setSelectedProjectId(projectId)
    setIsTaskDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">Loading projects...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-8 space-y-4">
        <div className="text-red-600 dark:text-red-400">{error}</div>
        <Button onClick={loadProjects} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Projects</h2>
          <p className="text-muted-foreground">Manage your projects and let AI generate tasks for you</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsTaskDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Task
          </Button>
          <Button onClick={() => setIsProjectDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Project
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <ProjectSearch filters={filters} onFiltersChange={setFilters} />

      {/* Results Summary */}
      {projects.length > 0 && (
        <div className="text-sm text-muted-foreground">
          Showing {filteredProjects.length} of {projects.length} projects
        </div>
      )}

      {projects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No projects yet</CardTitle>
            <CardDescription>Create your first project to get started with AI-generated tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button onClick={() => setIsProjectDialogOpen(true)} variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Create Project
              </Button>
              <Button onClick={() => setIsTaskDialogOpen(true)} variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add Manual Task
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredProjects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No projects match your filters</CardTitle>
            <CardDescription>Try adjusting your search criteria or clear the filters</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => setFilters({ search: "", status: [], dueDateFrom: undefined, dueDateTo: undefined })}
              variant="outline"
            >
              Clear All Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onUpdate={loadProjects}
              onDelete={handleDeleteProject}
              onAddTask={() => openAddTaskDialog(project.id)}
            />
          ))}
        </div>
      )}

      <AddProjectDialog
        open={isProjectDialogOpen}
        onOpenChange={setIsProjectDialogOpen}
        onProjectAdded={handleProjectAdded}
      />

      <AddTaskDialog
        open={isTaskDialogOpen}
        onOpenChange={setIsTaskDialogOpen}
        onTaskAdded={handleTaskAdded}
        projectId={selectedProjectId}
        projects={projects}
      />
    </div>
  )
}
