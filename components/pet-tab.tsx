"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Send, Sparkles, Heart, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { MonarchButterfly } from "@/components/monarch-butterfly"
import { chatWithMonarch } from "@/lib/monarch-ai"
import { cn } from "@/lib/utils"

interface ChatMessage {
  id: string
  type: "user" | "monarch"
  content: string
  timestamp: Date
}

export function PetTab() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [monarchMood, setMonarchMood] = useState<"happy" | "excited" | "thinking" | "sleepy">("happy")
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Initial greeting
  useEffect(() => {
    const initialMessage: ChatMessage = {
      id: "initial",
      type: "monarch",
      content:
        "Hello there! 🦋 I'm Monarch, your productivity butterfly! I'm here to help you with your tasks, projects, and daily goals. How are you feeling about your work today?",
      timestamp: new Date(),
    }
    setMessages([initialMessage])
  }, [])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: "user",
      content: inputMessage.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputMessage("")
    setIsLoading(true)
    setMonarchMood("thinking")

    try {
      const response = await chatWithMonarch(inputMessage.trim())

      const monarchMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "monarch",
        content: response,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, monarchMessage])
      setMonarchMood("happy")
    } catch (error) {
      console.error("Error chatting with Monarch:", error)

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "monarch",
        content:
          "Oh dear! 🦋 I seem to have gotten a bit dizzy there. Could you try asking me again? I'm here to help with your productivity!",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, errorMessage])
      setMonarchMood("sleepy")
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const suggestedQuestions = [
    "How am I doing with my tasks today?",
    "What should I focus on next?",
    "Show me my overdue items",
    "How can I be more productive?",
    "What's my daily task progress?",
  ]

  const handleSuggestionClick = (suggestion: string) => {
    setInputMessage(suggestion)
    inputRef.current?.focus()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Meet Monarch</h2>
          <p className="text-muted-foreground">Your AI productivity butterfly companion</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Heart className="h-3 w-3 text-red-500" />
            Mood: {monarchMood}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monarch Display */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              Monarch
            </CardTitle>
            <CardDescription>Your friendly productivity companion</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <MonarchButterfly mood={monarchMood} isLoading={isLoading} />
            <div className="text-center space-y-2">
              <p className="text-sm font-medium">Monarch the Butterfly</p>
              <p className="text-xs text-muted-foreground">
                I can help you track your progress, remind you about tasks, and give you productivity tips!
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Chat Interface */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Chat with Monarch</CardTitle>
            <CardDescription>Ask me about your tasks, projects, or productivity tips!</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Messages */}
            <ScrollArea ref={scrollAreaRef} className="h-[400px] w-full rounded-md border p-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-lg px-3 py-2 text-sm max-w-full",
                      message.type === "user"
                        ? "ml-auto bg-primary text-primary-foreground max-w-[80%]"
                        : "bg-muted max-w-[90%]",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {message.type === "monarch" && <span>🦋</span>}
                      <span
                        className={cn(
                          "font-medium text-xs",
                          message.type === "user" ? "text-primary-foreground/70" : "text-muted-foreground",
                        )}
                      >
                        {message.type === "user" ? "You" : "Monarch"}
                      </span>
                      <span
                        className={cn(
                          "text-xs",
                          message.type === "user" ? "text-primary-foreground/50" : "text-muted-foreground/70",
                        )}
                      >
                        {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-2 text-sm max-w-[90%]">
                    <div className="flex items-center gap-2">
                      <span>🦋</span>
                      <span className="font-medium text-xs text-muted-foreground">Monarch</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <RefreshCw className="h-3 w-3 animate-spin" />
                      <span className="text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Suggested Questions */}
            {messages.length <= 1 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Try asking me:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedQuestions.map((question, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSuggestionClick(question)}
                      className="text-xs"
                    >
                      {question}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                placeholder="Ask Monarch about your productivity..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                className="flex-1"
              />
              <Button onClick={handleSendMessage} disabled={!inputMessage.trim() || isLoading} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
