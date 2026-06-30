/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  AlertTriangle, 
  Brain, 
  Zap, 
  Clock, 
  CheckSquare, 
  TrendingUp, 
  Sparkles, 
  Plus, 
  RefreshCw,
  Calendar,
  Flame,
  ArrowRight
} from "lucide-react";
import { Task, FocusPlan } from "../types";
import { motion } from "motion/react";

interface DashboardProps {
  tasks: Task[];
  focusPlan: FocusPlan | null;
  onSelectTask: (task: Task) => void;
  onOpenPlanner: () => void;
  onAddTaskClick: () => void;
  onRefreshAI: () => void;
  aiLoading: boolean;
}

export default function Dashboard({
  tasks,
  focusPlan,
  onSelectTask,
  onOpenPlanner,
  onAddTaskClick,
  onRefreshAI,
  aiLoading
}: DashboardProps) {
  const [strategy, setStrategy] = useState<string | null>(null);
  const [loadingStrategy, setLoadingStrategy] = useState(false);

  const activeTasks = tasks.filter(t => !t.completed);
  const completedToday = tasks.filter(t => {
    if (!t.completed || !t.completedAt) return false;
    const today = new Date().toISOString().split("T")[0];
    return t.completedAt.startsWith(today);
  });

  // Calculate risk radar items (urgent intervention or high risk score)
  const riskRadarTasks = activeTasks
    .filter(t => t.aiPriority === "urgent_intervention" || (t.aiRiskScore && t.aiRiskScore > 50))
    .sort((a, b) => (b.aiRiskScore || 0) - (a.aiRiskScore || 0));

  // Quick Stats
  const totalTasksCount = activeTasks.length;
  const completedTodayCount = completedToday.length;
  const highRiskCount = activeTasks.filter(t => (t.aiRiskScore || 0) > 60).length;

  const fetchStrategyBoost = async () => {
    setLoadingStrategy(true);
    try {
      const res = await fetch("/api/ai/strategy-boost");
      const data = await res.json();
      if (data.success) {
        setStrategy(data.strategy);
      }
    } catch (e) {
      console.error("Error fetching strategy boost", e);
      setStrategy("Focus on breaking down your upcoming slides. Focus exclusively on structural narrative blocks before compilation.");
    } finally {
      setLoadingStrategy(false);
    }
  };

  return (
    <div className="space-y-6" id="dashboard-container">
      {/* Upper Welcoming Banner */}
      <div className="glass rounded-3xl p-6 md:p-8 relative overflow-hidden bg-purple-950/10 border-purple-500/20" id="welcome-banner">
        <div className="absolute top-0 left-0 w-full h-1 ai-gradient opacity-60" />
        <div className="absolute right-0 top-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -z-10" />
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/30 text-purple-300 border border-purple-800/50 text-xs font-mono mb-4" id="ai-active-badge">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span>PROACTIVE COGNITIVE SYSTEM ACTIVE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif italic text-purple-100 tracking-tight leading-snug" id="welcome-header">
            Shift from reminders to <span className="bg-clip-text text-transparent ai-gradient font-sans not-italic font-bold">meaningful action</span>.
          </h1>
          <p className="mt-2 text-sm text-neutral-400 leading-relaxed" id="welcome-desc">
            Your Productivity Companion proactively scans upcoming deadlines, analyzes cognitive workloads, and helps break down complex tasks to avoid deadline friction.
          </p>
          <div className="mt-5 flex flex-wrap gap-3" id="welcome-actions">
            <button
              onClick={onOpenPlanner}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-black font-semibold text-xs rounded-full hover:bg-neutral-200 transition-colors cursor-pointer shadow-lg shadow-purple-950/20"
              id="generate-plan-btn"
            >
              <Zap className="w-4 h-4 fill-current text-purple-600" />
              <span>Generate Micro-Focus Plan</span>
            </button>
            <button
              onClick={onAddTaskClick}
              className="flex items-center gap-1.5 px-5 py-2.5 glass text-white text-xs font-medium rounded-full hover:bg-white/5 transition-colors cursor-pointer"
              id="quick-add-btn"
            >
              <Plus className="w-4 h-4 text-purple-400" />
              <span>Add New Deadline</span>
            </button>
            <button
              onClick={onRefreshAI}
              disabled={aiLoading}
              className="flex items-center gap-1.5 px-4 py-2.5 glass text-neutral-400 hover:text-white text-xs rounded-full disabled:opacity-50 cursor-pointer"
              id="refresh-radar-btn"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? "animate-spin text-purple-400" : ""}`} />
              <span>Analyze Risk Radar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="metrics-grid">
        <div className="glass rounded-2xl p-4 flex items-center gap-4 hover:border-white/10 transition-colors" id="metric-active">
          <div className="p-3 rounded-xl bg-purple-950/20 text-purple-400 border border-purple-900/20">
            <CheckSquare className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-widest uppercase">ACTIVE DEEPLINES</div>
            <div className="text-xl font-semibold text-neutral-200">{totalTasksCount}</div>
          </div>
        </div>

        <div className="glass rounded-2xl p-4 flex items-center gap-4 hover:border-white/10 transition-colors" id="metric-completed">
          <div className="p-3 rounded-xl bg-purple-950/20 text-purple-400 border border-purple-900/20">
            <Flame className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-widest uppercase">COMPLETED TODAY</div>
            <div className="text-xl font-semibold text-neutral-200">{completedTodayCount}</div>
          </div>
        </div>

        <div className="glass rounded-2xl p-4 flex items-center gap-4 hover:border-white/10 transition-colors" id="metric-risks">
          <div className="p-3 rounded-xl bg-orange-950/20 border border-orange-900/20 text-orange-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-widest uppercase">RISK ALERT LEVEL</div>
            <div className="text-xl font-semibold text-orange-400">
              {highRiskCount > 0 ? `${highRiskCount} Threat(s)` : "Optimal"}
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-4 flex items-center gap-4 hover:border-white/10 transition-colors" id="metric-focus-plan">
          <div className="p-3 rounded-xl bg-purple-950/20 text-purple-400 border border-purple-900/20">
            <Clock className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-widest uppercase">CURRENT PLAN</div>
            <div className="text-xs font-semibold text-neutral-300 truncate max-w-[160px] mt-1">
              {focusPlan ? `${focusPlan.steps.length} Steps Active` : "No Focus Plan"}
            </div>
          </div>
        </div>
      </div>

      {/* Main Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-core">
        {/* Risk Radar Section */}
        <div className="lg:col-span-2 space-y-4" id="risk-radar-wrapper">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-purple-400" />
              <h2 className="text-base font-sans font-semibold text-neutral-200">AI Deadline Risk Radar</h2>
            </div>
            <span className="text-xs text-neutral-500 font-mono">Continuous Threat Assessment</span>
          </div>

          {riskRadarTasks.length === 0 ? (
            <div className="glass rounded-3xl p-8 text-center text-neutral-400 text-sm" id="radar-empty">
              <CheckSquare className="w-8 h-8 mx-auto text-purple-500/80 mb-2" />
              <p className="font-medium text-neutral-200">No imminent slip threats detected!</p>
              <p className="text-xs text-neutral-500 mt-1">All deadlines are comfortably buffered. Keep up the clean streak.</p>
            </div>
          ) : (
            <div className="space-y-3" id="radar-list">
              {riskRadarTasks.map((task) => (
                <div 
                  key={task.id}
                  className="glass rounded-2xl p-5 hover:bg-neutral-900/30 hover:border-white/10 transition-all group"
                  id={`radar-item-${task.id}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        (task.aiRiskScore || 0) > 80 
                          ? "bg-purple-500 pulse-slow" 
                          : "bg-orange-500"
                      }`} />
                      <span className="text-xs text-neutral-500 font-mono uppercase tracking-wider">{task.category}</span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-neutral-900/60 border border-white/5 text-neutral-400">
                        Effort: {task.estimatedHours}h
                      </span>
                    </div>

                    {/* Risk Badge */}
                    <div className="flex items-center gap-1.5" id={`risk-badge-box-${task.id}`}>
                      <span className="text-[10px] font-mono text-neutral-500">RISK INDEX</span>
                      <div className={`px-2 py-0.5 rounded text-xs font-mono font-semibold ${
                        (task.aiRiskScore || 0) > 80 
                          ? "bg-purple-950/60 border border-purple-800 text-purple-400" 
                          : "bg-orange-950/60 border border-orange-800 text-orange-400"
                      }`}>
                        {task.aiRiskScore}%
                      </div>
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-neutral-200 group-hover:text-white transition-colors">
                    {task.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                    {task.description}
                  </p>

                  {/* AI Feedback */}
                  {task.aiRiskReason && (
                    <div className="mt-3 p-3 bg-neutral-950/50 border border-white/5 rounded-lg flex gap-2" id={`ai-reason-${task.id}`}>
                      <Brain className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-purple-300 leading-relaxed font-sans">
                        <strong className="text-neutral-200 font-medium">Intervention Tip:</strong> {task.aiRiskReason}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-purple-500" />
                      Deadline: <strong className="text-neutral-300">{task.dueDate}</strong>
                    </span>
                    <button 
                      onClick={() => onSelectTask(task)}
                      className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer font-medium"
                    >
                      <span>Break down & tackle</span>
                      <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Strategic AI Panel */}
        <div className="space-y-4" id="sidebar-wrapper">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-sans font-semibold text-neutral-200">AI Tactical Coaching</h2>
          </div>

          {/* Focus Plan Card */}
          {focusPlan ? (
            <div className="glass rounded-3xl p-5 space-y-3 bg-purple-950/5 border-purple-500/20" id="active-plan-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-purple-400">ACTIVE ACTION PLAN</span>
                <span className="text-[10px] bg-purple-900/20 border border-purple-800/40 px-2 py-0.5 rounded text-purple-300 font-mono">
                  {focusPlan.energyLevel.toUpperCase()} ENERGY
                </span>
              </div>
              <h3 className="text-xs text-neutral-400 leading-snug">
                You committed to a <strong className="text-neutral-200">{focusPlan.availableMinutes} min</strong> block. Follow the sequenced steps to bypass mental friction.
              </h3>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1" id="active-steps-list">
                {focusPlan.steps.map((step, idx) => (
                  <div key={idx} className="p-2.5 bg-neutral-900/40 border border-white/5 rounded-lg text-xs flex gap-2">
                    <span className="w-5 h-5 rounded-full bg-neutral-950 border border-white/10 text-neutral-400 font-mono text-[10px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-semibold text-neutral-300 flex items-center gap-1.5">
                        <span>{step.taskTitle}</span>
                        <span className="text-[10px] font-mono text-purple-400">({step.duration}m)</span>
                      </div>
                      <p className="text-neutral-400 text-[10px] mt-0.5">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-purple-950/20 border border-purple-900/30 rounded-lg text-[10px] text-purple-300 font-sans italic leading-relaxed">
                💡 <strong className="text-neutral-200 font-medium">AI Coach:</strong> {focusPlan.aiCoachingTip}
              </div>

              <button
                onClick={onOpenPlanner}
                className="w-full text-center py-2.5 glass rounded-full text-xs text-white font-medium hover:bg-white/5 transition-colors cursor-pointer"
              >
                Modify Action Plan
              </button>
            </div>
          ) : (
            <div className="glass rounded-3xl p-5 text-center space-y-3" id="plan-trigger-card">
              <Zap className="w-8 h-8 mx-auto text-purple-400" />
              <h3 className="text-xs font-semibold text-neutral-200">Unlock Inertia: Assemble Micro-Plan</h3>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Stuck procrastinating on a complex task? Input your available minutes and energy level, and we will formulate a Pomodoro sprint tailored to your current focus index.
              </p>
              <button
                onClick={onOpenPlanner}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900/50 hover:bg-neutral-900 border border-white/5 text-purple-400 hover:text-purple-300 text-xs rounded-full transition-colors cursor-pointer"
              >
                <span>Formulate Sprint Block</span>
              </button>
            </div>
          )}

          {/* Strategy Boost Panel */}
          <div className="glass rounded-3xl p-5 space-y-3" id="strategy-boost-box">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-neutral-200">AI Daily Executive Briefing</span>
              </div>
            </div>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Analyze your current overall productivity posture and let Gemini formulate a core campaign strategy for today.
            </p>

            {strategy && (
              <div className="p-3 bg-neutral-950/60 border border-white/5 rounded-lg text-xs text-neutral-300 overflow-y-auto max-h-52 space-y-2 whitespace-pre-line font-sans" id="strategy-text">
                {strategy}
              </div>
            )}

            <button
              onClick={fetchStrategyBoost}
              disabled={loadingStrategy}
              className="w-full py-2.5 glass text-white text-xs font-medium rounded-full hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              id="get-strategy-btn"
            >
              {loadingStrategy ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin text-purple-400" />
                  <span>Synthesizing Posture...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>{strategy ? "Re-Generate Briefing" : "Generate Strategy Boost"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
