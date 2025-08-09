"use client"

import type * as React from "react"
import { BookOpen, Bot, Settings2, SquareTerminal } from "lucide-react"
import { usePathname } from "next/navigation"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()

  // Dynamic navigation data based on current path
  const data = {
    user: {
      name: "shadcn",
      email: "m@example.com",
      avatar: "/placeholder.svg?height=32&width=32",
    },
    team: {
      name: "Kurabachi",
      plan: "your productivity assistant",
    },
    navMain: [
      {
        title: "Dashboard",
        url: "/",
        icon: SquareTerminal,
        isActive: pathname === "/",
      },
      {
        title: "Pet",
        url: "/pet",
        icon: Bot,
        isActive: pathname === "/pet",
      },
      {
        title: "Tasks",
        url: "/tasks",
        icon: BookOpen,
        isActive: pathname === "/tasks",
      },
      {
        title: "Settings",
        url: "#",
        icon: Settings2,
        isActive: false,
      },
    ],
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher team={data.team} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
