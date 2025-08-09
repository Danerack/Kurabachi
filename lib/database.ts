"use client"

import { supabase } from "./supabase"
import type { Database } from "./supabase"

type Project = Database["public"]["Tables"]["projects"]["Row"]
type Task = Database["public"]["Tables"]["tasks"]["Row"]
type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"]
type TaskInsert = Database["public"]["Tables"]["tasks"]["Insert"]

// Project operations
export async function createProject(project: ProjectInsert): Promise<Project> {
  const { data, error } = await supabase.from("projects").insert(project).select().single()

  if (error) throw error
  return data
}

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await supabase.from("projects").select("*").order("created_at", { ascending: false })

  if (error) throw error
  return data || []
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project> {
  const { data, error } = await supabase.from("projects").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from("projects").delete().eq("id", id)

  if (error) throw error
}

// Task operations
export async function createTask(task: TaskInsert): Promise<Task> {
  const { data, error } = await supabase.from("tasks").insert(task).select().single()

  if (error) throw error
  return data
}

export async function getTasksByProject(projectId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("deadline", { ascending: true })

  if (error) throw error
  return data || []
}

export async function getAllTasks(): Promise<Task[]> {
  const { data, error } = await supabase.from("tasks").select("*").order("deadline", { ascending: true })

  if (error) throw error
  return data || []
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<Task> {
  const { data, error } = await supabase.from("tasks").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from("tasks").delete().eq("id", id)

  if (error) throw error
}

export async function createMultipleTasks(tasks: TaskInsert[]): Promise<Task[]> {
  const { data, error } = await supabase.from("tasks").insert(tasks).select()

  if (error) throw error
  return data || []
}
