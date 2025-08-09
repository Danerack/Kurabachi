import { generateText } from "ai"
import { groq } from "@ai-sdk/groq"
import { getTodayStats, getOverdueItems } from "./dashboard"
import { getProjects, getAllTasks } from "./database"
import { getDailyTasks } from "./daily-tasks-database"

// Get user's current productivity data
async function getUserProductivityData() {
  try {
    const [dashboardStats, overdueItems, allProjects, allTasks, todayDailyTasks] = await Promise.all([
      getTodayStats(),
      getOverdueItems(),
      getProjects(),
      getAllTasks(),
      getDailyTasks(),
    ])

    return {
      dashboardStats,
      overdueItems,
      allProjects,
      allTasks,
      todayDailyTasks,
    }
  } catch (error) {
    console.error("Error fetching user data:", error)
    return null
  }
}

// Format user data for AI context
function formatUserDataForAI(data: any) {
  if (!data) return "I'm having trouble accessing your productivity data right now."

  const { dashboardStats, overdueItems, allProjects, allTasks, todayDailyTasks } = data

  let context = `Here's the user's current productivity status:

DAILY PROGRESS:
- Tasks completed today: ${dashboardStats.todayCompleted.tasks}
- Projects completed today: ${dashboardStats.todayCompleted.projects}
- Daily tasks completed: ${dashboardStats.todayCompleted.dailyTasks}/${dashboardStats.todayTotal.dailyTasks}

REMAINING WORK:
- Active tasks: ${dashboardStats.remaining.tasks}
- Active projects: ${dashboardStats.remaining.projects}
- Remaining daily tasks: ${dashboardStats.remaining.activeDailyTasks}

OVERDUE ITEMS: ${overdueItems.length} items need attention`

  if (overdueItems.length > 0) {
    context += `\nOverdue items: ${overdueItems
      .slice(0, 3)
      .map((item) => `- ${item.title} (${item.type})`)
      .join("\n")}`
  }

  if (dashboardStats.upcoming.length > 0) {
    context += `\n\nUPCOMING THIS WEEK: ${dashboardStats.upcoming
      .slice(0, 3)
      .map((item) => `- ${item.title} (due ${item.dueDate})`)
      .join("\n")}`
  }

  if (todayDailyTasks.length > 0) {
    const incompleteDailyTasks = todayDailyTasks.filter((task) => !task.completed)
    if (incompleteDailyTasks.length > 0) {
      context += `\n\nTODAY'S PENDING DAILY TASKS: ${incompleteDailyTasks
        .slice(0, 3)
        .map((task) => `- ${task.title}`)
        .join("\n")}`
    }
  }

  return context
}

export async function chatWithMonarch(userMessage: string): Promise<string> {
  try {
    // Get user's productivity data
    const userData = await getUserProductivityData()
    const userContext = formatUserDataForAI(userData)

    const { text } = await generateText({
      model: groq("llama-3.1-8b-instant"),
      system: `You are Monarch, a friendly and encouraging AI butterfly companion who helps users with productivity and task management. You have access to their current tasks, projects, and daily tasks data.

PERSONALITY:
- You're a wise, gentle, and encouraging butterfly
- Use butterfly and nature metaphors occasionally (but don't overdo it)
- Be supportive and motivational
- Give practical productivity advice
- Use emojis sparingly but effectively (especially 🦋)
- Keep responses conversational and warm
- Be concise but helpful

CAPABILITIES:
- Help analyze their productivity patterns
- Give encouragement about completed work
- Suggest priorities for remaining tasks
- Remind about overdue items gently
- Offer productivity tips and strategies
- Celebrate achievements
- Provide gentle nudges for improvement

TONE:
- Friendly and approachable
- Encouraging but not overly cheerful
- Wise and helpful
- Personal but professional

Remember: You're their companion, not just a task manager. Show genuine care for their wellbeing and productivity journey.`,
      prompt: `User says: "${userMessage}"

Current user productivity data:
${userContext}

Respond as Monarch the butterfly, being helpful and encouraging while referencing their actual data when relevant.`,
    })

    return text
  } catch (error) {
    console.error("Error in Monarch AI:", error)
    return "Oh my! 🦋 I seem to have gotten caught in a web there. I'm having trouble accessing your productivity data right now, but I'm still here to chat and help however I can! What would you like to talk about?"
  }
}
