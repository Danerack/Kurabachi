"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, FolderOpen, CheckSquare, CalendarDays, ExternalLink } from "lucide-react"
import { format, isToday, isTomorrow } from "date-fns"
import { cn } from "@/lib/utils"
import type { UpcomingItem } from "@/lib/dashboard"

interface UpcomingItemsProps {
  items: UpcomingItem[]
  title?: string
  showAll?: boolean
  onViewAll?: () => void
  maxItems?: number
}

export function UpcomingItems({
  items,
  title = "Upcoming Items",
  showAll = false,
  onViewAll,
  maxItems = 5,
}: UpcomingItemsProps) {
  const displayItems = showAll ? items : items.slice(0, maxItems)

  const getItemIcon = (type: UpcomingItem["type"]) => {
    switch (type) {
      case "project":
        return FolderOpen
      case "task":
        return CheckSquare
      case "daily-task":
        return CalendarDays
    }
  }

  const getItemTypeLabel = (type: UpcomingItem["type"]) => {
    switch (type) {
      case "project":
        return "Project"
      case "task":
        return "Task"
      case "daily-task":
        return "Daily Task"
    }
  }

  const getDateLabel = (dateStr: string) => {
    const date = new Date(dateStr)
    if (isToday(date)) return "Today"
    if (isTomorrow(date)) return "Tomorrow"
    return format(date, "MMM d")
  }

  const getDueBadgeVariant = (daysUntilDue: number, isOverdue: boolean) => {
    if (isOverdue) return "destructive"
    if (daysUntilDue === 0) return "default"
    if (daysUntilDue <= 2) return "secondary"
    return "outline"
  }

  const getPriorityColor = (priority?: "low" | "medium" | "high") => {
    switch (priority) {
      case "high":
        return "bg-red-500"
      case "medium":
        return "bg-yellow-500"
      case "low":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No upcoming items</p>
            <p className="text-sm">You're all caught up!</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            {title}
          </CardTitle>
          {!showAll && items.length > maxItems && onViewAll && (
            <Button variant="ghost" size="sm" onClick={onViewAll}>
              <ExternalLink className="h-4 w-4 mr-1" />
              View All ({items.length})
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {displayItems.map((item) => {
            const ItemIcon = getItemIcon(item.type)
            return (
              <div
                key={`${item.type}-${item.id}`}
                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  <ItemIcon className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{item.title}</span>
                      {item.priority && <div className={cn("w-2 h-2 rounded-full", getPriorityColor(item.priority))} />}
                    </div>
                    {item.projectName && <p className="text-xs text-muted-foreground">in {item.projectName}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {getItemTypeLabel(item.type)}
                  </Badge>
                  <Badge variant={getDueBadgeVariant(item.daysUntilDue, item.isOverdue)} className="text-xs">
                    {item.isOverdue ? `${Math.abs(item.daysUntilDue)} days overdue` : getDateLabel(item.dueDate)}
                  </Badge>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
