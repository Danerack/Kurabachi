"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

interface ProductivityOverviewProps {
  weeklyRates: {
    projectCompletionRate: number
    taskCompletionRate: number
    dailyTaskCompletionRate: number
  }
  monthlyRates: {
    projectCompletionRate: number
    taskCompletionRate: number
    dailyTaskCompletionRate: number
  }
  totalRates: {
    projectCompletionRate: number
    taskCompletionRate: number
    dailyTaskCompletionRate: number
  }
}

export function ProductivityOverview({ weeklyRates, monthlyRates, totalRates }: ProductivityOverviewProps) {
  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous) return TrendingUp
    if (current < previous) return TrendingDown
    return Minus
  }

  const getTrendColor = (current: number, previous: number) => {
    if (current > previous) return "text-green-600 dark:text-green-400"
    if (current < previous) return "text-red-600 dark:text-red-400"
    return "text-muted-foreground"
  }

  const productivityItems = [
    {
      label: "Projects",
      weekly: weeklyRates.projectCompletionRate,
      monthly: monthlyRates.projectCompletionRate,
      total: totalRates.projectCompletionRate,
    },
    {
      label: "Tasks",
      weekly: weeklyRates.taskCompletionRate,
      monthly: monthlyRates.taskCompletionRate,
      total: totalRates.taskCompletionRate,
    },
    {
      label: "Daily Tasks",
      weekly: weeklyRates.dailyTaskCompletionRate,
      monthly: monthlyRates.dailyTaskCompletionRate,
      total: totalRates.dailyTaskCompletionRate,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Productivity Overview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {productivityItems.map((item) => {
          const WeeklyTrendIcon = getTrendIcon(item.weekly, item.monthly)
          const MonthlyTrendIcon = getTrendIcon(item.monthly, item.total)

          return (
            <div key={item.label} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{item.label}</span>
                <span className="text-sm text-muted-foreground">Completion Rates</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {/* Weekly */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">This Week</span>
                    <div className="flex items-center gap-1">
                      <span className="font-medium">{item.weekly}%</span>
                      <WeeklyTrendIcon className={cn("h-3 w-3", getTrendColor(item.weekly, item.monthly))} />
                    </div>
                  </div>
                  <Progress value={item.weekly} className="h-1.5" />
                </div>

                {/* Monthly */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">This Month</span>
                    <div className="flex items-center gap-1">
                      <span className="font-medium">{item.monthly}%</span>
                      <MonthlyTrendIcon className={cn("h-3 w-3", getTrendColor(item.monthly, item.total))} />
                    </div>
                  </div>
                  <Progress value={item.monthly} className="h-1.5" />
                </div>

                {/* Total */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">All Time</span>
                    <span className="font-medium">{item.total}%</span>
                  </div>
                  <Progress value={item.total} className="h-1.5" />
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
