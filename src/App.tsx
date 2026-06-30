/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  Brain, 
  Zap, 
  Clock, 
  CheckSquare, 
  BarChart2, 
  BookOpen, 
  RefreshCw,
  AlertTriangle,
  Mail,
  RotateCcw
} from "lucide-react";

// Types
import { Task, FocusSession, DailyReflection, FocusPlan } from "./types";

// Components
import Dashboard from "./components/Dashboard";
import TaskList from "./components/TaskList";
import FocusTimer from "./components/FocusTimer";
import ProactiveAI from "./components/ProactiveAI";
import Analytics from "./components/Analytics";

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<"dashboard" | "tasks" | "timer" | "coaching" | "analytics">("dashboard");

  // Core Data States
  const [tasks, setTasks] = useState<Task[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [dailyReflections, setDailyReflections] = useState<DailyReflection[]>([]);
  const [focusPlan, setFocusPlan] = useState<FocusPlan | null>(null);

  // Loaders
  const [loading, setLoading] = useState(true);
  const [aiPrioritizeLoading, setAiPrioritizeLoading] = useState(false);
  const [breakdownLoading, setBreakdownLoading] = useState<string | null>(null);

  // Active Selected Task to lock onto Focus Timer
  const [activeLockedTask, setActiveLockedTask] = useState<Task | null>(null);

  // Live ticking UTC time
  const [currentTime, setCurrentTime] = useState<string>("");

  // Fetch all state data from server
  const fetchAppData = async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const res = await fetch("/api/data");
      const data = await res.json();
      setTasks(data.tasks || []);
      setFocusSessions(data.focusSessions || []);
      setDailyReflections(data.dailyReflections || []);
      setFocusPlan(data.currentFocusPlan || null);
    } catch (e) {
      console.error("Error loading application state:", e);
    } finally {
      setLoading(false);
    }
  };

  // Run AI prioritization risk scan on startup
  const triggerAIRiskPrioritize = async () => {
    setAiPrioritizeLoading(true);
    try {
      const res = await fetch("/api/ai/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localTime: new Date().toISOString() })
      });
      const data = await res.json();
      if (data.success && data.tasks) {
        setTasks(data.tasks);
      }
    } catch (e) {
      console.error("AI Prioritize risk engine error:", e);
    } finally {
      setAiPrioritizeLoading(false);
    }
  };

  // Initial Data Fetch and setup ticking clock
  useEffect(() => {
    fetchAppData(true).then(() => {
      // Proactively scan deadlines on load to keep Risk Radar up to date!
      triggerAIRiskPrioritize();
    });

    // Update ticking clock
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const clockInterval = setInterval(updateClock, 1000);

    return () => clearInterval(clockInterval);
  }, []);

  // Handler: Add Task
  const handleAddTask = async (taskData: Omit<Task, "id" | "subtasks">) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData)
      });
      const data = await res.json();
      if (data.success) {
        await fetchAppData();
        // Immediately run AI risk radar update on the new task pool
        triggerAIRiskPrioritize();
      }
    } catch (e) {
      console.error("Error adding task:", e);
    }
  };

  // Handler: Delete Task
  const handleDeleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        setTasks(prev => prev.filter(t => t.id !== id));
        if (activeLockedTask?.id === id) setActiveLockedTask(null);
      }
    } catch (e) {
      console.error("Error deleting task:", e);
    }
  };

  // Handler: Update Task details (including subtasks checklists)
  const handleUpdateTask = async (updatedTask: Task) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTask)
      });
      const data = await res.json();
      if (data.success) {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
        if (activeLockedTask?.id === updatedTask.id) {
          setActiveLockedTask(updatedTask);
        }
      }
    } catch (e) {
      console.error("Error updating task:", e);
    }
  };

  // Handler: Log Focus Session
  const handleLogFocusSession = async (sessionData: any) => {
    try {
      const res = await fetch("/api/focus-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sessionData)
      });
      const data = await res.json();
      if (data.success) {
        // Refresh local memory as subtask might have been marked complete in storage
        await fetchAppData();
      }
    } catch (e) {
      console.error("Error logging focus session:", e);
    }
  };

  // Handler: AI Subtasks Breakdown Engine
  const handleTriggerBreakdown = async (taskId: string) => {
    setBreakdownLoading(taskId);
    try {
      const res = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId })
      });
      const data = await res.json();
      if (data.success && data.task) {
        setTasks(prev => prev.map(t => t.id === taskId ? data.task : t));
        if (activeLockedTask?.id === taskId) {
          setActiveLockedTask(data.task);
        }
      }
    } catch (e) {
      console.error("AI breakdown error:", e);
    } finally {
      setBreakdownLoading(null);
    }
  };

  // Handler: Lock a Task directly into the Pomodoro active space
  const handleLockTask = (task: Task) => {
    setActiveLockedTask(task);
    setActiveTab("timer");
  };

  // Reset Storage back to defaults
  const handleResetAppStorage = async () => {
    if (!confirm("Are you sure you want to reset all deadlines, focus sessions, and reflection logs to the pristine system defaults?")) return;
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        await fetchAppData();
        triggerAIRiskPrioritize();
        setActiveLockedTask(null);
        setActiveTab("dashboard");
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-neutral-200 flex flex-col font-sans selection:bg-purple-500/30 selection:text-white" id="applet-root">
      {/* Upper Navigation Header */}
      <header className="border-b border-white/5 bg-[#030303]/40 backdrop-blur-md sticky top-0 z-40" id="global-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4" id="header-container">
          
          {/* Logo Branding */}
          <div className="flex items-center gap-2.5" id="header-branding">
            <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-xl">
              <Brain className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-neutral-200">Productivity Companion</span>
              <div className="text-[10px] text-neutral-500 font-mono flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                <span>Plan, Prioritize & Act</span>
              </div>
            </div>
          </div>

          {/* Core Ticking Clock & Status metadata */}
          <div className="hidden md:flex items-center gap-6 text-xs font-mono text-neutral-500" id="header-metadata">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-purple-400" />
              <span>TIME: <strong className="text-neutral-200 font-medium">{currentTime}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-purple-400" />
              <span className="text-neutral-300">hema2007l22@gmail.com</span>
            </div>
          </div>

          {/* Reset button */}
          <button
            onClick={handleResetAppStorage}
            title="Reset storage variables"
            className="p-2 text-neutral-500 hover:text-rose-400 hover:bg-rose-950/20 rounded-full border border-transparent hover:border-rose-900/20 transition-all cursor-pointer text-xs flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono text-[10px]">RESET DB</span>
          </button>
        </div>
      </header>

      {/* Main Section containing tab switches */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6" id="main-content-layout">
        
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-white/5 pb-3 overflow-x-auto gap-4" id="navigation-tabs-box">
          <nav className="flex gap-1 bg-neutral-900/60 p-1 rounded-full border border-white/5" id="tab-links">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "dashboard" 
                  ? "bg-white text-black shadow-lg shadow-white/5" 
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab("tasks")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "tasks" 
                  ? "bg-white text-black shadow-lg shadow-white/5" 
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Campaigns</span>
            </button>

            <button
              onClick={() => setActiveTab("timer")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "timer" 
                  ? "bg-white text-black shadow-lg shadow-white/5" 
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Sprint Zone</span>
            </button>

            <button
              onClick={() => setActiveTab("coaching")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "coaching" 
                  ? "bg-white text-black shadow-lg shadow-white/5" 
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <Brain className="w-4 h-4" />
              <span>AI Coaching</span>
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeTab === "analytics" 
                  ? "bg-white text-black shadow-lg shadow-white/5" 
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>Analytics</span>
            </button>
          </nav>
        </div>

        {/* Global loader during initial startup */}
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3" id="app-loading-state">
            <RefreshCw className="w-8 h-8 text-purple-400 animate-spin" />
            <p className="text-sm font-mono text-neutral-500">Loading proactive productivity records...</p>
          </div>
        ) : (
          <div className="flex-1" id="active-tab-render">
            {activeTab === "dashboard" && (
              <Dashboard
                tasks={tasks}
                focusPlan={focusPlan}
                onSelectTask={handleLockTask}
                onOpenPlanner={() => setActiveTab("coaching")}
                onAddTaskClick={() => {
                  setActiveTab("tasks");
                }}
                onRefreshAI={triggerAIRiskPrioritize}
                aiLoading={aiPrioritizeLoading}
              />
            )}

            {activeTab === "tasks" && (
              <TaskList
                tasks={tasks}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onUpdateTask={handleUpdateTask}
                onTriggerBreakdown={handleTriggerBreakdown}
                onSelectTask={handleLockTask}
                breakdownLoading={breakdownLoading}
              />
            )}

            {activeTab === "timer" && (
              <FocusTimer
                activeTask={activeLockedTask}
                onLogFocusSession={handleLogFocusSession}
                tasks={tasks}
                onSelectTask={setActiveLockedTask}
              />
            )}

            {activeTab === "coaching" && (
              <ProactiveAI
                tasks={tasks}
                focusPlan={focusPlan}
                onPlanGenerated={setFocusPlan}
                dailyReflections={dailyReflections}
                onReflectionAdded={(ref) => setDailyReflections(prev => [ref, ...prev])}
                onLockTask={handleLockTask}
              />
            )}

            {activeTab === "analytics" && (
              <Analytics
                tasks={tasks}
                focusSessions={focusSessions}
                dailyReflections={dailyReflections}
              />
            )}
          </div>
        )}
      </main>

      {/* Page Footer */}
      <footer className="border-t border-white/5 bg-[#030303] py-6 text-center text-xs text-neutral-500" id="global-footer">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>AI Productivity Companion &copy; 2026. All rights reserved.</span>
          <span className="font-mono text-[10px]">Designed for focus & cognitive alignment.</span>
        </div>
      </footer>
    </div>
  );
}
