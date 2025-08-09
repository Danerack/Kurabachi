"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProjectsTab } from "@/components/projects-tab"
import { DailyTasksTab } from "@/components/daily-tasks-tab"
import { StatisticsTab } from "@/components/statistics-tab"

export function TaskTabs() {
  return (
    <div className="w-full">
      <Tabs defaultValue="projects" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="daily-tasks">Daily Tasks</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
        </TabsList>
        <TabsContent value="projects" className="space-y-4">
          <ProjectsTab />
        </TabsContent>
        <TabsContent value="daily-tasks" className="space-y-4">
          <DailyTasksTab />
        </TabsContent>
        <TabsContent value="statistics" className="space-y-4">
          <StatisticsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
