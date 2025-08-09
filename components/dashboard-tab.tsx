"use client"

import { useState, useEffect } from "react"
import {
  RefreshCw,
  CheckCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Target,
  CheckSquare,
  FolderOpen,
  CalendarDays,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DashboardCard } from "@/components/dashboard-card"
import { UpcomingItems } from "@/components/upcoming-items"
import { ItemList } from "@/components/item-list"
import { getTodayStats, getOverdueItems } from "@/lib/dashboard"
import type { DashboardStats, UpcomingItem } from "@/lib/dashboard"

export function DashboardTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [overdueItems, setOverdueItems] = useState<UpcomingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [dashboardStats, overdue] = await Promise.all([getTodayStats(), getOverdueItems()])

      setStats(dashboardStats)
      setOverdueItems(overdue)
    } catch (error: any) {
      console.error("Error loading dashboard data:", error)
      setError(`Failed to load dashboard: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center gap-2 text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading dashboard...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
            <p className="text-muted-foreground">Your productivity overview</p>
          </div>
        </div>

        <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertDescription className="text-red-700 dark:text-red-300">{error}</AlertDescription>
        </Alert>

        <div className="flex justify-center">
          <Button onClick={loadDashboardData} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">No dashboard data available</div>
      </div>
    )
  }

  const totalCompleted = stats.todayCompleted.tasks + stats.todayCompleted.projects + stats.todayCompleted.dailyTasks
  const totalRemaining = stats.remaining.tasks + stats.remaining.projects + stats.remaining.activeDailyTasks

  // Calculate completion rate for daily tasks
  const dailyTaskCompletionRate =
    stats.todayTotal.dailyTasks > 0
      ? Math.round((stats.todayCompleted.dailyTasks / stats.todayTotal.dailyTasks) * 100)
      : 0

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Welcome back! Here's your productivity overview for{" "}
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
        <Button onClick={loadDashboardData} variant="outline" size="sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Today's Completion Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Completed Today"
          icon={CheckCircle}
          value={totalCompleted}
          subtitle={`${stats.todayCompleted.tasks} tasks, ${stats.todayCompleted.projects} projects, ${stats.todayCompleted.dailyTasks} daily tasks`}
          trend="up"
          className="border-green-200 dark:border-green-800"
        />

        <DashboardCard
          title="Daily Tasks Progress"
          icon={Calendar}
          value={`${stats.todayCompleted.dailyTasks}/${stats.todayTotal.dailyTasks}`}
          subtitle="Today's daily tasks"
          progress={dailyTaskCompletionRate}
          className="border-blue-200 dark:border-blue-800"
        />

        <DashboardCard
          title="Remaining Work"
          icon={Clock}
          value={totalRemaining}
          subtitle={`${stats.remaining.tasks} tasks, ${stats.remaining.projects} projects left`}
          className="border-orange-200 dark:border-orange-800"
        />

        <DashboardCard
          title="Overdue Items"
          icon={AlertTriangle}
          value={overdueItems.length}
          subtitle={overdueItems.length > 0 ? "Need attention" : "All caught up!"}
          trend={overdueItems.length > 0 ? "down" : "neutral"}
          badge={
            overdueItems.length > 0
              ? { text: "Action needed", variant: "destructive" }
              : { text: "On track", variant: "default" }
          }
          className="border-red-200 dark:border-red-800"
        />
      </div>

      {/* Detailed Breakdown */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Today's Breakdown
            </CardTitle>
            <CardDescription>Your progress across different work types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Tasks</span>
                <span className="text-sm text-muted-foreground">
                  {stats.todayCompleted.tasks} completed • {stats.remaining.tasks} remaining
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Projects</span>
                <span className="text-sm text-muted-foreground">
                  {stats.todayCompleted.projects} completed • {stats.remaining.projects} active
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Daily Tasks</span>
                <span className="text-sm text-muted-foreground">
                  {stats.todayCompleted.dailyTasks}/{stats.todayTotal.dailyTasks} completed
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Quick Stats
            </CardTitle>
            <CardDescription>Key productivity metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Daily Task Completion</span>
                <span className="text-sm font-semibold">{dailyTaskCompletionRate}%</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Upcoming Items</span>
                <span className="text-sm font-semibold">{stats.upcoming.length}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Items Needing Attention</span>
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">{overdueItems.length}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Work - Tabbed Interface for cleaner layout */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Work</CardTitle>
          <CardDescription>Your latest tasks, projects, and daily activities</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="tasks" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="tasks" className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4" />
                Tasks ({stats.recentTasks.length})
              </TabsTrigger>
              <TabsTrigger value="projects" className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4" />
                Projects ({stats.recentProjects.length})
              </TabsTrigger>
              <TabsTrigger value="daily" className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                Daily ({stats.todayDailyTasks.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="tasks" className="mt-4">
              <ItemList
                items={stats.recentTasks}
                title=""
                icon={CheckSquare}
                emptyMessage="No active tasks"
                maxItems={3}
                showAll={true}
              />
            </TabsContent>

            <TabsContent value="projects" className="mt-4">
              <ItemList
                items={stats.recentProjects}
                title=""
                icon={FolderOpen}
                emptyMessage="No active projects"
                maxItems={3}
                showAll={true}
              />
            </TabsContent>

            <TabsContent value="daily" className="mt-4">
              <ItemList
                items={stats.todayDailyTasks}
                title=""
                icon={CalendarDays}
                emptyMessage="No daily tasks for today"
                maxItems={3}
                showAll={true}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Upcoming Items - Only show if there are items */}
      {(stats.upcoming.length > 0 || overdueItems.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {stats.upcoming.length > 0 && (
            <UpcomingItems items={stats.upcoming.slice(0, 4)} title="Upcoming This Week" maxItems={4} />
          )}
          {overdueItems.length > 0 && (
            <UpcomingItems items={overdueItems.slice(0, 4)} title="Needs Attention" maxItems={4} />
          )}
        </div>
      )}
    </div>
  )
}
