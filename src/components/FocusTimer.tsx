/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle, 
  Brain, 
  Sparkles, 
  Zap, 
  Volume2, 
  VolumeX,
  Smile,
  AlertCircle
} from "lucide-react";
import { Task, Subtask } from "../types";

interface FocusTimerProps {
  activeTask: Task | null;
  onLogFocusSession: (session: {
    taskId: string;
    taskTitle: string;
    subtaskId?: string;
    subtaskTitle?: string;
    durationMinutes: number;
    energyBefore: "high" | "medium" | "low";
    energyAfter: "high" | "medium" | "low";
    focusRating: number;
  }) => void;
  tasks: Task[];
  onSelectTask: (task: Task | null) => void;
}

export default function FocusTimer({
  activeTask,
  onLogFocusSession,
  tasks,
  onSelectTask
}: FocusTimerProps) {
  // Timer States
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [selectedSubtaskId, setSelectedSubtaskId] = useState<string>("");
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  
  // Post-Session Logger States
  const [showLogModal, setShowLogModal] = useState(false);
  const [energyBefore, setEnergyBefore] = useState<"high" | "medium" | "low">("medium");
  const [energyAfter, setEnergyAfter] = useState<"high" | "medium" | "low">("medium");
  const [focusRating, setFocusRating] = useState<number>(4);

  // AI Cognitive Intervention States
  const [coachingTip, setCoachingTip] = useState<string>("Click 'I'm distracted' if you feel the urge to procrastinate. Focus is a muscle!");
  const [coachingLoading, setCoachingLoading] = useState(false);

  // Ref
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronize dropdown selection if props change
  useEffect(() => {
    if (activeTask) {
      setSelectedTaskId(activeTask.id);
      // Select first uncompleted subtask if any
      const uncompletedSub = activeTask.subtasks.find(s => !s.completed);
      if (uncompletedSub) {
        setSelectedSubtaskId(uncompletedSub.id);
      } else {
        setSelectedSubtaskId("");
      }
    }
  }, [activeTask]);

  // Handle Timer Countdown
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const startTimer = () => {
    if (!selectedTaskId) {
      alert("Please select a target task before starting your sprint!");
      return;
    }
    setIsRunning(true);
  };

  const pauseTimer = () => {
    setIsRunning(false);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(durationMinutes * 60);
  };

  const handleTimerComplete = () => {
    setIsRunning(false);
    setShowLogModal(true);
    // Beep sound
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, context.currentTime); // A4
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + 1);
    } catch (e) {
      console.log("Audio feedback failed");
    }
  };

  const handleTriggerLog = () => {
    const matchedTask = tasks.find(t => t.id === selectedTaskId);
    if (!matchedTask) return;

    const matchedSub = matchedTask.subtasks.find(s => s.id === selectedSubtaskId);

    onLogFocusSession({
      taskId: selectedTaskId,
      taskTitle: matchedTask.title,
      subtaskId: selectedSubtaskId || undefined,
      subtaskTitle: matchedSub ? matchedSub.title : undefined,
      durationMinutes,
      energyBefore,
      energyAfter,
      focusRating
    });

    setShowLogModal(false);
    resetTimer();
  };

  // AI Coach Intervention
  const handleCoachingIntervention = async () => {
    const matchedTask = tasks.find(t => t.id === selectedTaskId);
    const taskTitleStr = matchedTask ? matchedTask.title : "Unspecified Goal";

    setCoachingLoading(true);
    try {
      const res = await fetch("/api/ai/strategy-boost");
      const data = await res.json();
      
      // We will ask the strategy engine or generate an immediate cognitive shift tip
      const tips = [
        `Tackling "${taskTitleStr}"? Action cures fear. Agree to type just 3 sentences, then you can stop. Most procrastination is just transition friction.`,
        `Your energy might be mismatching "${taskTitleStr}". Close your eyes, inhale for 4 seconds, exhale for 8, and commit to 5 minutes of low-fidelity work.`,
        `Don't optimize yet! Focus on making a bad, rough first draft of your active step. Writing a draft is 90% easier than writing the final product.`,
        `Remove the phone from your room immediately. Your brain is seeking dopamine. Protect this 25-minute boundary like a sacred appointment.`
      ];

      const chosen = tips[Math.floor(Math.random() * tips.length)];
      setCoachingTip(chosen);
    } catch (e) {
      console.error(e);
      setCoachingTip("Commit to working for just 5 minutes. If you still want to stop, you have permission to do so. Starting is the hardest part!");
    } finally {
      setCoachingLoading(false);
    }
  };

  // Formatting helpers
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const targetTask = tasks.find(t => t.id === selectedTaskId);
  const targetSubtask = targetTask?.subtasks.find(s => s.id === selectedSubtaskId);

  return (
    <div className="space-y-6" id="focustimer-container">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Countdown Display */}
        <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 flex flex-col items-center justify-center relative" id="countdown-card">
          <div className="absolute top-4 left-4 text-xs font-mono text-neutral-500">
            Sprint Zone
          </div>

          {/* Core circular-like progress block */}
          <div className="relative flex items-center justify-center w-64 h-64 mb-6 mt-4" id="circular-timer-box">
            {/* SVG circle background representation */}
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="110"
                className="stroke-neutral-900/60"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="128"
                cy="128"
                r="110"
                className="stroke-purple-500 transition-all duration-1000"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray="691"
                strokeDashoffset={691 - (691 * (timeLeft / (durationMinutes * 60)))}
              />
            </svg>

            <div className="text-center z-10">
              <div className="text-5xl font-mono font-medium text-slate-100 tracking-tight" id="timer-digits">
                {formatTime(timeLeft)}
              </div>
              <div className="text-[10px] text-purple-400 font-mono tracking-widest mt-1.5 uppercase font-medium">
                {isRunning ? "DEEP INTERVAL" : "PAUSED"}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-4 mb-4" id="timer-controls">
            <button
              onClick={resetTimer}
              className="p-3.5 glass hover:bg-white/5 text-neutral-300 rounded-full transition-colors cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            {isRunning ? (
              <button
                onClick={pauseTimer}
                className="p-5 bg-orange-500 hover:bg-orange-400 text-black rounded-full transition-all scale-110 cursor-pointer shadow-lg shadow-orange-950/20"
                title="Pause Sprint"
              >
                <Pause className="w-6 h-6 fill-current" />
              </button>
            ) : (
              <button
                onClick={startTimer}
                className="p-5 bg-white hover:bg-neutral-200 text-black rounded-full transition-all scale-110 cursor-pointer shadow-lg"
                title="Initiate Sprint"
              >
                <Play className="w-6 h-6 fill-current" />
              </button>
            )}

            <button
              onClick={handleTimerComplete}
              className="p-3.5 glass hover:bg-white/5 text-purple-400 rounded-full transition-colors cursor-pointer"
              title="Manually Complete & Log"
            >
              <CheckCircle className="w-5 h-5 text-purple-400" />
            </button>
          </div>

          {/* Presets */}
          <div className="flex gap-2 text-xs font-mono" id="preset-buttons">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                onClick={() => {
                  setDurationMinutes(mins);
                  setTimeLeft(mins * 60);
                  setIsRunning(false);
                }}
                disabled={isRunning}
                className={`px-4 py-1.5 rounded-full transition-colors cursor-pointer ${
                  durationMinutes === mins 
                    ? "bg-purple-500/20 border border-purple-500/40 text-purple-300" 
                    : "bg-neutral-950/40 hover:bg-neutral-900/40 text-neutral-500 disabled:opacity-40"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        {/* Task Lock & AI Focus Coach Panel */}
        <div className="space-y-4" id="target-selection-card">
          <div className="glass rounded-3xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-200">Focus Lock Connection</h3>

            <div className="space-y-3">
              {/* Task Dropdown selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">TARGET DEADLINE</label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => {
                    setSelectedTaskId(e.target.value);
                    const t = tasks.find(x => x.id === e.target.value);
                    if (t) {
                      onSelectTask(t);
                      const uncompletedSub = t.subtasks.find(s => !s.completed);
                      setSelectedSubtaskId(uncompletedSub ? uncompletedSub.id : "");
                    }
                  }}
                  className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                >
                  <option value="">-- Choose active target --</option>
                  {tasks.filter(t => !t.completed).map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>

              {/* Subtask Dropdown selector */}
              {targetTask && targetTask.subtasks.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">MICRO ACTION STEP</label>
                  <select
                    value={selectedSubtaskId}
                    onChange={(e) => setSelectedSubtaskId(e.target.value)}
                    className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                  >
                    <option value="">-- Tackle overall parent task --</option>
                    {targetTask.subtasks.map(s => (
                      <option key={s.id} value={s.id}>{s.completed ? "✓ " : "☐ "}{s.title}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {targetTask ? (
              <div className="p-3 bg-neutral-950/60 border border-white/5 rounded-xl text-xs animate-fadeIn" id="active-focus-summary">
                <span className="text-[10px] font-mono text-neutral-500">ENGAGED OBJECTIVE</span>
                <p className="font-semibold text-neutral-300 mt-1">{targetTask.title}</p>
                {targetSubtask && (
                  <p className="text-purple-400 text-[11px] mt-1">
                    🎯 Step: <strong className="font-medium">{targetSubtask.title}</strong>
                  </p>
                )}
                {targetTask.aiRiskReason && (
                  <p className="text-neutral-500 text-[10px] mt-2 border-t border-white/5 pt-1.5 italic font-sans leading-relaxed">
                    AI: {targetTask.aiRiskReason}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-4 bg-neutral-950/60 border border-white/5 rounded-xl text-xs text-neutral-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-neutral-600" />
                <span>Select a task to anchor your focus timeline and unlock coaching resources.</span>
              </div>
            )}
          </div>

          {/* AI Cognitive Coach Intervention card */}
          <div className="glass rounded-3xl p-5 space-y-3 bg-purple-950/5 border-purple-500/20" id="cognitive-coach-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Brain className="w-4.5 h-4.5 text-purple-400 animate-pulse" />
                <span className="text-xs font-semibold text-neutral-200">AI Cognitive Pivot</span>
              </div>
            </div>

            <div className="p-3 bg-neutral-950/80 border border-white/5 rounded-xl text-xs" id="coach-tip-box">
              {coachingLoading ? (
                <div className="flex items-center justify-center gap-2 py-2">
                  <RotateCcw className="w-3.5 h-3.5 text-purple-400 animate-spin" />
                  <span className="text-neutral-500 font-mono text-[10px]">Calling coach...</span>
                </div>
              ) : (
                <p className="text-neutral-300 leading-relaxed italic">{coachingTip}</p>
              )}
            </div>

            <button
              onClick={handleCoachingIntervention}
              disabled={coachingLoading}
              className="w-full py-2.5 bg-orange-950/40 hover:bg-orange-950/60 text-orange-300 text-xs font-semibold border border-orange-800/40 rounded-full transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              id="distract-intervention-btn"
            >
              <Zap className="w-3.5 h-3.5 text-orange-400" />
              <span>I'm feeling distracted!</span>
            </button>
          </div>
        </div>
      </div>

      {/* Logger Modal Backdrop */}
      {showLogModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" id="focus-logger-modal">
          <div className="glass rounded-3xl max-w-md w-full p-6 space-y-4 bg-neutral-950/90 border border-white/10">
            <div className="text-center">
              <CheckCircle className="w-12 h-12 text-purple-400 mx-auto mb-2" />
              <h2 className="text-lg font-bold text-neutral-200">Deep Block Achieved!</h2>
              <p className="text-xs text-neutral-400 mt-1">You just logged a full {durationMinutes}-minute focus interval. Let's document your cognitive alignment.</p>
            </div>

            <div className="space-y-3">
              {/* Energy levels matching */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">ENERGY BEFORE</label>
                  <select
                    value={energyBefore}
                    onChange={(e) => setEnergyBefore(e.target.value as any)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 outline-none"
                  >
                    <option value="high">High Energy</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low Energy</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">ENERGY AFTER</label>
                  <select
                    value={energyAfter}
                    onChange={(e) => setEnergyAfter(e.target.value as any)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 outline-none"
                  >
                    <option value="high">High Energy</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low Energy</option>
                  </select>
                </div>
              </div>

              {/* Focus Quality Rating Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-neutral-500">
                  <span>COGNITIVE FOCUS QUALITY</span>
                  <span className="text-purple-400 font-bold">{focusRating}/5</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={focusRating}
                  onChange={(e) => setFocusRating(parseInt(e.target.value))}
                  className="w-full accent-purple-500 h-1.5 bg-neutral-900 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setShowLogModal(false)}
                className="px-4 py-2 glass rounded-full text-neutral-400 hover:text-white text-xs transition-colors cursor-pointer"
              >
                Skip logging
              </button>
              <button
                onClick={handleTriggerLog}
                className="px-5 py-2 bg-white text-black font-semibold text-xs rounded-full hover:bg-neutral-200 transition-all cursor-pointer"
              >
                Save Focus Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
