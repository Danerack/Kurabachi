"use client"

import { useState, useEffect } from "react"
import { RefreshCw, FolderOpen, CheckSquare, Calendar, BarChart3, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { StatisticsCard } from "@/components/statistics-card"
import { ProductivityOverview } from "@/components/productivity-overview"
import { getComprehensiveStatistics, getProductivityMetrics } from "@/lib/statistics"
import type { TimeBasedStatistics } from "@/lib/statistics"

export function StatisticsTab() {
  const [statistics, setStatistics] = useState<TimeBasedStatistics | null>(null)
  const [productivityMetrics, setProductivityMetrics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("weekly")

  const loadStatistics = async () => {
    try {
      setLoading(true)
      setError(null)

      const [statsData, metricsData] = await Promise.all([getComprehensiveStatistics(), getProductivityMetrics()])

      setStatistics(statsData)
      setProductivityMetrics(metricsData)
    } catch (error: any) {
      console.error("Error loading statistics:", error)
      setError(`Failed to load statistics: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatistics()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center gap-2 text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading statistics...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Statistics</h2>
            <p className="text-muted-foreground">Track your productivity and progress</p>
          </div>
        </div>

        <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
          <AlertDescription className="text-red-700 dark:text-red-300">{error}</AlertDescription>
        </Alert>

        <div className="flex justify-center">
          <Button onClick={loadStatistics} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (!statistics || !productivityMetrics) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">No statistics available</div>
      </div>
    )
  }

  const currentStats = statistics[activeTab as keyof TimeBasedStatistics]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Statistics</h2>
          <p className="text-muted-foreground">Track your productivity and progress across all your work</p>
        </div>
        <Button onClick={loadStatistics} variant="outline" size="sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Time Period Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="weekly">This Week</TabsTrigger>
          <TabsTrigger value="monthly">This Month</TabsTrigger>
          <TabsTrigger value="total">All Time</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-6">
          {/* Overview Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <StatisticsCard
              title="Projects"
              icon={FolderOpen}
              total={currentStats.projects.total}
              completed={currentStats.projects.completed}
              overdue={currentStats.projects.overdue}
              active={currentStats.projects.active}
              className="border-blue-200 dark:border-blue-800"
            />

            <StatisticsCard
              title="Tasks"
              icon={CheckSquare}
              total={currentStats.tasks.total}
              completed={currentStats.tasks.completed}
              overdue={currentStats.tasks.overdue}
              active={currentStats.tasks.active}
              className="border-green-200 dark:border-green-800"
            />

            <StatisticsCard
              title="Daily Tasks"
              icon={Calendar}
              total={currentStats.dailyTasks.total}
              completed={currentStats.dailyTasks.completed}
              overdue={currentStats.dailyTasks.missed}
              active={currentStats.dailyTasks.active}
              overdueLabel="Missed"
              className="border-purple-200 dark:border-purple-800"
            />
          </div>

          {/* Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                {activeTab === "weekly" ? "This Week's" : activeTab === "monthly" ? "This Month's" : "Overall"} Summary
              </CardTitle>
              <CardDescription>
                {activeTab === "weekly"
                  ? "Your productivity metrics for the current week"
                  : activeTab === "monthly"
                    ? "Your productivity metrics for the current month"
                    : "Your all-time productivity metrics"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {currentStats.projects.total + currentStats.tasks.total + currentStats.dailyTasks.total}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Items</div>
                </div>

                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {currentStats.projects.completed + currentStats.tasks.completed + currentStats.dailyTasks.completed}
                  </div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>

                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {currentStats.projects.overdue + currentStats.tasks.overdue + currentStats.dailyTasks.missed}
                  </div>
                  <div className="text-sm text-muted-foreground">Overdue/Missed</div>
                </div>

                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {currentStats.projects.active + currentStats.tasks.active + currentStats.dailyTasks.active}
                  </div>
                  <div className="text-sm text-muted-foreground">Active</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Productivity Overview - Always visible */}
      <ProductivityOverview
        weeklyRates={productivityMetrics.weekly}
        monthlyRates={productivityMetrics.monthly}
        totalRates={productivityMetrics.total}
      />

      {/* Quick Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Quick Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="font-medium">Most Productive Area</h4>
              <p className="text-sm text-muted-foreground">
                {(() => {
                  const rates = productivityMetrics.total
                  const highest = Math.max(
                    rates.projectCompletionRate,
                    rates.taskCompletionRate,
                    rates.dailyTaskCompletionRate,
                  )
                  if (highest === rates.projectCompletionRate)
                    return "Projects - You're great at completing full projects!"
                  if (highest === rates.taskCompletionRate) return "Tasks - You excel at finishing individual tasks!"
                  return "Daily Tasks - You're consistent with daily habits!"
                })()}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Area for Improvement</h4>
              <p className="text-sm text-muted-foreground">
                {(() => {
                  const rates = productivityMetrics.total
                  const lowest = Math.min(
                    rates.projectCompletionRate,
                    rates.taskCompletionRate,
                    rates.dailyTaskCompletionRate,
                  )
                  if (lowest === rates.projectCompletionRate)
                    return "Focus on breaking down projects into smaller, manageable tasks."
                  if (lowest === rates.taskCompletionRate)
                    return "Consider setting more realistic deadlines for your tasks."
                  return "Try setting up recurring daily tasks to build better habits."
                })()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
