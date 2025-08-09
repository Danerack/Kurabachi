"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface StatisticsCardProps {
  title: string
  icon: LucideIcon
  total: number
  completed: number
  overdue: number
  active: number
  className?: string
  overdueLabel?: string
}

export function StatisticsCard({
  title,
  icon: Icon,
  total,
  completed,
  overdue,
  active,
  className,
  overdueLabel = "Overdue",
}: StatisticsCardProps) {
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <Card className={cn("transition-all hover:shadow-md", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Total Count */}
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold">{total}</span>
            <Badge variant="outline" className="text-xs">
              Total
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Completion Rate</span>
              <span className="font-medium">{completionRate}%</span>
            </div>
            <Progress value={completionRate} className="h-2" />
          </div>

          {/* Status Breakdown */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <div className="font-semibold text-green-600 dark:text-green-400">{completed}</div>
              <div className="text-muted-foreground">Done</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-red-600 dark:text-red-400">{overdue}</div>
              <div className="text-muted-foreground">{overdueLabel}</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-blue-600 dark:text-blue-400">{active}</div>
              <div className="text-muted-foreground">Active</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
