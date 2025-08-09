"use client"

import type React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckSquare, FolderOpen, CalendarDays, ExternalLink, CheckCircle2 } from "lucide-react"
import { format, isToday, isTomorrow } from "date-fns"
import { cn } from "@/lib/utils"
import type { UpcomingItem } from "@/lib/dashboard"

interface ItemListProps {
  items: UpcomingItem[]
  title: string
  icon: React.ComponentType<{ className?: string }>
  emptyMessage?: string
  showAll?: boolean
  onViewAll?: () => void
  maxItems?: number
}

export function ItemList({
  items,
  title,
  icon: Icon,
  emptyMessage = "No items found",
  showAll = false,
  onViewAll,
  maxItems = 5,
}: ItemListProps) {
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

  const getItemTypeColor = (type: UpcomingItem["type"]) => {
    switch (type) {
      case "project":
        return "bg-blue-500"
      case "task":
        return "bg-green-500"
      case "daily-task":
        return "bg-purple-500"
    }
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

  const getDateLabel = (dateStr: string, type: UpcomingItem["type"]) => {
    if (type === "daily-task") return "Today"
    const date = new Date(dateStr)
    if (isToday(date)) return "Today"
    if (isTomorrow(date)) return "Tomorrow"
    return format(date, "MMM d")
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <div className="h-12 w-12 mx-auto mb-3 opacity-50 flex items-center justify-center">
          <Icon className="h-8 w-8" />
        </div>
        <p className="text-sm">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {title && (
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-medium">
            <Icon className="h-4 w-4" />
            {title}
          </h3>
          {!showAll && items.length > maxItems && onViewAll && (
            <Button variant="ghost" size="sm" onClick={onViewAll}>
              <ExternalLink className="h-4 w-4 mr-1" />
              View All ({items.length})
            </Button>
          )}
        </div>
      )}

      <div className="space-y-2">
        {displayItems.map((item) => {
          const ItemIcon = getItemIcon(item.type)
          return (
            <div
              key={`${item.type}-${item.id}`}
              className={cn(
                "flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors",
                item.completed && "opacity-60 bg-muted/30",
              )}
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="relative">
                  <ItemIcon className="h-4 w-4 text-muted-foreground" />
                  <div className={cn("absolute -top-1 -right-1 w-2 h-2 rounded-full", getItemTypeColor(item.type))} />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("font-medium text-sm", item.completed && "line-through text-muted-foreground")}>
                      {item.title}
                    </span>
                    {item.priority && <div className={cn("w-2 h-2 rounded-full", getPriorityColor(item.priority))} />}
                    {item.completed && <CheckCircle2 className="h-3 w-3 text-green-600" />}
                  </div>
                  {item.projectName && <p className="text-xs text-muted-foreground">in {item.projectName}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.type !== "daily-task" && (
                  <Badge variant="outline" className="text-xs">
                    {getDateLabel(item.dueDate, item.type)}
                  </Badge>
                )}
                {item.isOverdue && (
                  <Badge variant="destructive" className="text-xs">
                    Overdue
                  </Badge>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
