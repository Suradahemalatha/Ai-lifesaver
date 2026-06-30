/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Brain, 
  Zap, 
  Sparkles, 
  CheckSquare, 
  Square, 
  Smile, 
  Calendar, 
  Clock, 
  AlertTriangle,
  RotateCcw,
  BookOpen,
  Send,
  Loader2
} from "lucide-react";
import { Task, FocusPlan, DailyReflection } from "../types";

interface ProactiveAIProps {
  tasks: Task[];
  focusPlan: FocusPlan | null;
  onPlanGenerated: (plan: FocusPlan) => void;
  dailyReflections: DailyReflection[];
  onReflectionAdded: (reflection: DailyReflection) => void;
  onLockTask: (task: Task) => void;
}

export default function ProactiveAI({
  tasks,
  focusPlan,
  onPlanGenerated,
  dailyReflections,
  onReflectionAdded,
  onLockTask
}: ProactiveAIProps) {
  // Planner State
  const [minutes, setMinutes] = useState(45);
  const [energy, setEnergy] = useState<"high" | "medium" | "low">("medium");
  const [planningLoading, setPlanningLoading] = useState(false);

  // Reflection State
  const [showReflectForm, setShowReflectForm] = useState(true);
  const [reflectEnergy, setReflectEnergy] = useState<"high" | "medium" | "low">("medium");
  const [reflectRating, setReflectRating] = useState(4);
  const [blockers, setBlockers] = useState("");
  const [reflectLoading, setReflectLoading] = useState(false);
  const [recentFeedback, setRecentFeedback] = useState<string | null>(null);

  // Focus steps completed tracker (locally inside the plan)
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanningLoading(true);
    setCompletedSteps({});
    try {
      const res = await fetch("/api/ai/generate-focus-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availableMinutes: minutes, energyLevel: energy })
      });
      const data = await res.json();
      if (data.success) {
        onPlanGenerated(data.focusPlan);
      }
    } catch (e) {
      console.error(e);
      // Local fallback formulation
      const fallbackPlan: FocusPlan = {
        id: "plan-f-" + Math.random().toString(36).substring(2, 5),
        createdAt: new Date().toISOString(),
        availableMinutes: minutes,
        energyLevel: energy,
        steps: [
          {
            taskId: "task-1",
            taskTitle: tasks[0]?.title || "Upcoming Deadline",
            duration: Math.min(minutes, 25),
            description: "Deep work interval. Minimize distractions and commit to the hardest step."
          }
        ],
        aiCoachingTip: "Protect your momentum by focusing exclusively on a single objective."
      };
      onPlanGenerated(fallbackPlan);
    } finally {
      setPlanningLoading(false);
    }
  };

  const handleCreateReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    setReflectLoading(true);
    try {
      const res = await fetch("/api/daily-reflections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ energyLevel: reflectEnergy, rating: reflectRating, blockers })
      });
      const data = await res.json();
      if (data.success) {
        onReflectionAdded(data.reflection);
        setRecentFeedback(data.reflection.aiFeedback);
        setShowReflectForm(false);
        setBlockers("");
      }
    } catch (e) {
      console.error(e);
      setRecentFeedback("Excellent work documenting your alignment today! Tomorrow, let's schedule difficult tasks before lunch.");
    } finally {
      setReflectLoading(false);
    }
  };

  const toggleStep = (idx: number) => {
    setCompletedSteps(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6" id="proactive-ai-container">
      {/* Upper grid for planner & Reflection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sprint Formulator panel */}
        <div className="glass rounded-3xl p-5 space-y-4" id="sprint-planner-panel">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-sans font-semibold text-slate-200">AI Micro-Sprint Formulator</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Specify your timeline constraints and current energy level. The companion analyzes outstanding tasks and constructs a personalized step-by-step cognitive itinerary.
          </p>

          <form onSubmit={handleGeneratePlan} className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-950 p-4 rounded-2xl border border-white/5">
            <div className="space-y-1">
              <label className="text-[10px] text-neutral-500 font-mono tracking-wider">AVAILABLE TIME</label>
              <select
                value={minutes}
                onChange={(e) => setMinutes(parseInt(e.target.value))}
                className="w-full bg-neutral-900 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
              >
                <option value={15}>15 Minutes (Micro focus)</option>
                <option value={30}>30 Minutes (One sprint)</option>
                <option value={45}>45 Minutes (Optimized blocks)</option>
                <option value={60}>60 Minutes (Deep immersion)</option>
                <option value={90}>90 Minutes (Maximum Campaign)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-neutral-500 font-mono tracking-wider">CURRENT ENERGY PROFILE</label>
              <div className="flex gap-1.5 h-8">
                {["low", "medium", "high"].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setEnergy(level as any)}
                    className={`flex-1 rounded-lg text-xs capitalize transition-all border font-mono cursor-pointer ${
                      energy === level
                        ? "bg-purple-950/60 border-purple-500 text-purple-300 font-semibold"
                        : "bg-neutral-900 border-white/5 text-neutral-500"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={planningLoading}
                className="w-full py-2.5 bg-white text-black font-semibold text-xs rounded-full hover:bg-neutral-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                id="formulate-plan-submit"
              >
                {planningLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-black" />
                    <span>Analyzing Deadlines & Budgeting...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-purple-600 fill-current" />
                    <span>Formulate Focused Sprint Plan</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Active Plan Timeline Rendering */}
          {focusPlan && (
            <div className="space-y-3 pt-2" id="active-timeline-box">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-xs font-mono text-purple-400 font-medium">YOUR MICRO PLAN</span>
                <span className="text-[10px] text-neutral-500">Formulated {new Date(focusPlan.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>

              <div className="relative border-l border-white/5 pl-4 ml-2.5 space-y-4" id="timeline-steps">
                {focusPlan.steps.map((step, idx) => {
                  const isDone = completedSteps[idx];
                  const linkedTask = tasks.find(t => t.id === step.taskId);

                  return (
                    <div key={idx} className="relative group" id={`plan-step-row-${idx}`}>
                      {/* Circle Timeline node */}
                      <div className={`absolute -left-[23px] top-1.5 w-4 h-4 rounded-full border transition-colors flex items-center justify-center ${
                        isDone 
                          ? "bg-purple-500 border-purple-500" 
                          : "bg-neutral-950 border-white/10"
                      }`}>
                        {isDone && <span className="text-[9px] text-black font-bold">✓</span>}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <h4 className={`text-xs font-semibold ${isDone ? "text-neutral-600 line-through" : "text-neutral-200"}`}>
                            {step.taskTitle} {step.subtaskTitle ? `→ ${step.subtaskTitle}` : ""}
                          </h4>
                          <p className="text-[11px] text-neutral-400 max-w-sm">{step.description}</p>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] shrink-0 font-mono">
                          <span className="bg-neutral-900 border border-white/5 px-2 py-0.5 rounded-full text-neutral-400">
                            ⏱️ {step.duration}m
                          </span>
                          
                          {linkedTask && !isDone && (
                            <button
                              onClick={() => onLockTask(linkedTask)}
                              className="text-purple-400 hover:text-purple-300 font-bold hover:underline cursor-pointer"
                              title="Engage on Focus Timer"
                            >
                              Lock
                            </button>
                          )}

                          <button
                            onClick={() => toggleStep(idx)}
                            className="text-neutral-400 hover:text-purple-400 cursor-pointer font-medium"
                          >
                            {isDone ? "Undo" : "Done"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 bg-purple-950/20 border border-purple-900/30 rounded-xl text-xs flex gap-2">
                <Brain className="w-5 h-5 text-purple-400 shrink-0" />
                <p className="text-purple-300 leading-relaxed font-sans">
                  <strong className="text-neutral-200 font-medium">Coaching Alignment:</strong> {focusPlan.aiCoachingTip}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Daily Coach Review & Reflections Panel */}
        <div className="glass rounded-3xl p-5 space-y-4" id="daily-coaching-panel">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-sans font-semibold text-slate-200">AI Daily Reflection Review</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            True growth is structural. Check-in daily to review performance, log focus metrics, document blockers, and receive proactive advice from Gemini on schedule changes.
          </p>

          {showReflectForm ? (
            <form onSubmit={handleCreateReflection} className="space-y-4 bg-neutral-950 p-4 rounded-2xl border border-white/5" id="reflect-form">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Submit Evening Reflection</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">AVERAGE ENERGY TODAY</label>
                  <select
                    value={reflectEnergy}
                    onChange={(e) => setReflectEnergy(e.target.value as any)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                  >
                    <option value="high">High Energy (Highly Productive)</option>
                    <option value="medium">Medium (Steady flow)</option>
                    <option value="low">Low Energy (Sluggish / Fatigued)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500">
                    <span>DAY SATISFACTION</span>
                    <span className="text-purple-400 font-bold">{reflectRating}/5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={reflectRating}
                    onChange={(e) => setReflectRating(parseInt(e.target.value))}
                    className="w-full accent-purple-500 h-1.5 bg-neutral-900 rounded-lg cursor-pointer mt-2"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">BLOCKERS & COGNITIVE INTERRUPTS</label>
                <textarea
                  required
                  placeholder="What threw you off or distracted you today? (e.g. constant meetings, slack noise, fatigue, ambiguous tasks)"
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  rows={2}
                  className="w-full bg-neutral-900 border border-white/5 focus:border-purple-500/40 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none resize-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={reflectLoading}
                className="w-full py-2.5 bg-white text-black font-bold text-xs rounded-full hover:bg-neutral-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                {reflectLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                    <span>Analyzing blockers & synthesizing guidance...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Synthesize Evening Advice</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="bg-neutral-950 p-4 border border-white/5 rounded-2xl space-y-4 animate-fadeIn" id="reflection-feedback-box">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-purple-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>AI Coaching Advice Received</span>
                </h3>
                <button
                  onClick={() => setShowReflectForm(true)}
                  className="text-[10px] text-neutral-500 hover:text-neutral-300 font-mono underline cursor-pointer"
                >
                  Write another reflection
                </button>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed whitespace-pre-line bg-neutral-900/60 p-4 rounded-xl border border-white/5 font-sans">
                {recentFeedback}
              </p>
            </div>
          )}

          {/* Reflections History Timeline */}
          {dailyReflections.length > 0 && (
            <div className="space-y-3 pt-2" id="reflections-history">
              <h3 className="text-xs font-semibold text-neutral-400 font-mono">Past Coach Reflections</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1" id="history-scroller">
                {dailyReflections.map((ref) => (
                  <div key={ref.id} className="p-3 bg-neutral-950/60 border border-white/5 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-neutral-500">{ref.date}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-neutral-900 border border-white/5 px-2 py-0.5 rounded-full text-neutral-400 capitalize">
                          🔋 {ref.energyLevel} energy
                        </span>
                        <span className="text-[10px] text-purple-400 font-bold font-mono">★ {ref.rating}/5</span>
                      </div>
                    </div>
                    {ref.blockers && (
                      <p className="text-neutral-500 text-[10px] italic font-sans">
                        Blocker documented: "{ref.blockers}"
                      </p>
                    )}
                    <p className="text-neutral-300 text-[10px] leading-relaxed border-t border-white/5 pt-1.5 font-sans">
                      <strong>Coach Insight:</strong> {ref.aiFeedback}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
