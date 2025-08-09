"use client"

import { cn } from "@/lib/utils"

interface MonarchButterflyProps {
  mood: "happy" | "excited" | "thinking" | "sleepy"
  isLoading?: boolean
  className?: string
}

export function MonarchButterfly({ mood, isLoading = false, className }: MonarchButterflyProps) {
  const getMoodAnimation = () => {
    switch (mood) {
      case "excited":
        return "animate-bounce"
      case "thinking":
        return "animate-pulse"
      case "sleepy":
        return "animate-pulse opacity-70"
      default:
        return "hover:scale-110 transition-transform duration-300"
    }
  }

  const getMoodColor = () => {
    switch (mood) {
      case "excited":
        return "text-yellow-500"
      case "thinking":
        return "text-blue-500"
      case "sleepy":
        return "text-gray-400"
      default:
        return "text-orange-500"
    }
  }

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      {/* Butterfly */}
      <div className={cn("text-8xl cursor-pointer select-none", getMoodAnimation(), getMoodColor())}>🦋</div>

      {/* Floating particles when excited */}
      {mood === "excited" && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-2 left-2 text-yellow-400 animate-ping">✨</div>
          <div className="absolute top-4 right-4 text-pink-400 animate-ping animation-delay-200">💫</div>
          <div className="absolute bottom-6 left-6 text-purple-400 animate-ping animation-delay-500">⭐</div>
        </div>
      )}

      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute -bottom-2 flex items-center gap-1">
          <div className="w-1 h-1 bg-current rounded-full animate-bounce"></div>
          <div className="w-1 h-1 bg-current rounded-full animate-bounce animation-delay-200"></div>
          <div className="w-1 h-1 bg-current rounded-full animate-bounce animation-delay-500"></div>
        </div>
      )}

      {/* Mood indicator */}
      <div className="mt-2 text-xs text-muted-foreground capitalize">{mood === "thinking" ? "Thinking..." : mood}</div>
    </div>
  )
}
