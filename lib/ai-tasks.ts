"use server"

import { generateText } from "ai"
import { groq } from "@ai-sdk/groq"

export interface Task {
  id: string
  title: string
  description: string
  deadline: string
  completed: boolean
}

function extractJsonFromText(text: string): any {
  // Remove any markdown code blocks
  let cleanText = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim()

  // Try to find JSON array in the text
  const jsonMatch = cleanText.match(/\[[\s\S]*\]/)
  if (jsonMatch) {
    cleanText = jsonMatch[0]
  }

  try {
    return JSON.parse(cleanText)
  } catch (error) {
    // If direct parsing fails, try to find and extract JSON more aggressively
    const lines = text.split("\n")
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (line.startsWith("[")) {
        // Found potential start of JSON array, try to parse from here
        const remainingText = lines.slice(i).join("\n")
        const endIndex = remainingText.lastIndexOf("]")
        if (endIndex !== -1) {
          const jsonCandidate = remainingText.substring(0, endIndex + 1)
          try {
            return JSON.parse(jsonCandidate)
          } catch (e) {
            continue
          }
        }
      }
    }
    throw new Error("No valid JSON found in response")
  }
}

export async function generateProjectTasks(projectName: string, description: string, dueDate: Date): Promise<Task[]> {
  try {
    const { text } = await generateText({
      model: groq("llama-3.1-8b-instant"),
      system: `You are a project management AI assistant. You must respond with ONLY a valid JSON array, no other text.

The JSON array must have this exact structure:
[
  {
    "title": "Task title",
    "description": "Brief task description", 
    "deadline": "YYYY-MM-DD"
  }
]

IMPORTANT: 
- Return ONLY the JSON array, no explanations or markdown
- Generate 3-6 tasks depending on project complexity
- Tasks should be actionable and specific
- Deadlines should be logical and spread between now and the project due date
- Earlier tasks should have earlier deadlines
- Consider dependencies between tasks`,
      prompt: `Create tasks for this project:

Project Name: ${projectName}
Description: ${description}
Project Due Date: ${dueDate.toISOString().split("T")[0]}
Today's Date: ${new Date().toISOString().split("T")[0]}

Return only the JSON array of tasks.`,
    })

    console.log("AI Response:", text) // Debug log

    // Parse the AI response with improved error handling
    const tasksData = extractJsonFromText(text)

    if (!Array.isArray(tasksData)) {
      throw new Error("Response is not an array")
    }

    // Convert to Task objects with IDs and validation
    const tasks: Task[] = tasksData.map((taskData: any, index: number) => {
      if (!taskData.title || !taskData.description || !taskData.deadline) {
        throw new Error(`Invalid task data at index ${index}`)
      }

      return {
        id: crypto.randomUUID(),
        title: taskData.title,
        description: taskData.description,
        deadline: new Date(taskData.deadline).toISOString(),
        completed: false,
      }
    })

    return tasks
  } catch (error) {
    console.error("Error generating tasks:", error)

    // Enhanced fallback tasks based on project info
    const daysBetween = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    const taskCount = Math.min(Math.max(3, Math.floor(daysBetween / 7)), 6)

    const fallbackTasks: Task[] = []

    // Generate fallback tasks with better spacing
    for (let i = 0; i < taskCount; i++) {
      const taskDeadline = new Date(Date.now() + (daysBetween / taskCount) * (i + 1) * 24 * 60 * 60 * 1000)

      let title = ""
      let desc = ""

      switch (i) {
        case 0:
          title = "Project Planning & Research"
          desc = `Plan and research requirements for ${projectName}`
          break
        case 1:
          title = "Initial Setup & Preparation"
          desc = "Set up necessary tools and prepare project foundation"
          break
        case taskCount - 1:
          title = "Final Review & Completion"
          desc = "Review, test, and finalize all project deliverables"
          break
        default:
          title = `Implementation Phase ${i}`
          desc = `Execute core development work for ${projectName}`
      }

      fallbackTasks.push({
        id: crypto.randomUUID(),
        title,
        description: desc,
        deadline: taskDeadline.toISOString(),
        completed: false,
      })
    }

    return fallbackTasks
  }
}
