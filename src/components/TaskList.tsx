/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  CheckSquare, 
  Square, 
  Plus, 
  Trash2, 
  Brain, 
  Calendar, 
  Zap, 
  Clock, 
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Tag,
  Check,
  ChevronRight,
  Info
} from "lucide-react";
import { Task, Subtask } from "../types";

interface TaskListProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, "id" | "subtasks">) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask: (task: Task) => void;
  onTriggerBreakdown: (taskId: string) => void;
  onSelectTask: (task: Task) => void;
  breakdownLoading: string | null;
}

export default function TaskList({
  tasks,
  onAddTask,
  onDeleteTask,
  onUpdateTask,
  onTriggerBreakdown,
  onSelectTask,
  breakdownLoading
}: TaskListProps) {
  // Filter States
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activePriority, setActivePriority] = useState<string>("All");
  const [activeEnergy, setActiveEnergy] = useState<string>("All");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("2");
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const [category, setCategory] = useState("Work");
  const [energyRequired, setEnergyRequired] = useState<"high" | "medium" | "low">("medium");

  const categories = ["All", ...Array.from(new Set(tasks.map(t => t.category)))];

  // Apply filters
  const filteredTasks = tasks.filter(task => {
    const categoryMatch = activeCategory === "All" || task.category === activeCategory;
    const priorityMatch = activePriority === "All" || task.priority === activePriority;
    const energyMatch = activeEnergy === "All" || task.energyRequired === activeEnergy;
    return categoryMatch && priorityMatch && energyMatch;
  });

  const activeFiltered = filteredTasks.filter(t => !t.completed);
  const completedFiltered = filteredTasks.filter(t => t.completed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;

    onAddTask({
      title,
      description,
      dueDate,
      estimatedHours: parseFloat(estimatedHours) || 1,
      completed: false,
      priority,
      category: category.trim() || "Work",
      energyRequired
    });

    // Reset Form
    setTitle("");
    setDescription("");
    setDueDate("");
    setEstimatedHours("2");
    setPriority("medium");
    setCategory("Work");
    setEnergyRequired("medium");
    setShowAddForm(false);
  };

  const toggleTaskCompletion = (task: Task) => {
    const updated = {
      ...task,
      completed: !task.completed,
      completedAt: !task.completed ? new Date().toISOString() : undefined
    };
    onUpdateTask(updated);
  };

  const toggleSubtaskCompletion = (task: Task, subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(sub => {
      if (sub.id === subtaskId) {
        return { ...sub, completed: !sub.completed };
      }
      return sub;
    });

    // Heuristic: If all subtasks completed, we don't auto-complete parent, but we can update it
    onUpdateTask({
      ...task,
      subtasks: updatedSubtasks
    });
  };

  return (
    <div className="space-y-6" id="tasklist-container">
      {/* Filters and Search Bar */}
      <div className="glass rounded-3xl p-5 space-y-4" id="filters-panel">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-semibold text-slate-200">System Filtration</h2>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white text-black font-semibold text-xs rounded-full hover:bg-neutral-200 transition-colors cursor-pointer shadow-lg shadow-purple-950/10"
            id="toggle-add-form-btn"
          >
            <Plus className="w-4 h-4 text-purple-600" />
            <span>{showAddForm ? "Collapse Form" : "Create Deadline"}</span>
          </button>
        </div>

        {/* Add Form Panel */}
        {showAddForm && (
          <form onSubmit={handleSubmit} className="p-5 bg-neutral-900/40 border border-white/5 rounded-2xl space-y-4 animate-fadeIn" id="add-task-form">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Configure New Deadline</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">TASK TITLE</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Build API specification deck"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">DUE DATE</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">DESCRIPTION</label>
                <textarea
                  placeholder="What details exist? Be descriptive so the AI breakdown engine can extract high-quality subtasks."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none resize-none focus:border-purple-500/40 transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-neutral-500 font-mono tracking-wider">CATEGORY</label>
                <input
                  type="text"
                  placeholder="e.g. Work, Study, Health"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-neutral-950 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 md:col-span-1">
                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">HOURS</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="w-full bg-neutral-950 border border-white/5 rounded-lg px-2.5 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">PRIORITY</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-neutral-950 border border-white/5 rounded-lg px-2 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-500 font-mono tracking-wider">ENERGY</label>
                  <select
                    value={energyRequired}
                    onChange={(e) => setEnergyRequired(e.target.value as any)}
                    className="w-full bg-neutral-950 border border-white/5 rounded-lg px-2 py-2 text-xs text-neutral-200 outline-none focus:border-purple-500/40 transition-colors"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 glass rounded-full text-neutral-400 hover:text-white text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-white text-black font-semibold text-xs rounded-full hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Confirm Add
              </button>
            </div>
          </form>
        )}

        {/* Horizontal Filters Scroll */}
        <div className="flex flex-wrap items-center gap-4 text-xs pt-3 border-t border-white/5" id="filter-selectors">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5">
            <span className="text-neutral-500 font-mono text-[10px] uppercase tracking-wider">Category:</span>
            <div className="flex gap-1 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                    activeCategory === cat 
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/40" 
                      : "bg-neutral-900/40 hover:bg-neutral-800/40 text-neutral-400 border border-white/5"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Priority Pill Selectors */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-mono text-[10px] uppercase tracking-wider">Priority:</span>
            <div className="flex gap-1">
              {["All", "high", "medium", "low"].map((p) => (
                <button
                  key={p}
                  onClick={() => setActivePriority(p)}
                  className={`px-2.5 py-0.5 rounded-full capitalize text-[11px] transition-colors cursor-pointer ${
                    activePriority === p 
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/40" 
                      : "bg-neutral-900/40 hover:bg-neutral-800/40 text-neutral-500 border border-white/5"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Energy Pill Selectors */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-mono text-[10px] uppercase tracking-wider">Energy:</span>
            <div className="flex gap-1">
              {["All", "high", "medium", "low"].map((e) => (
                <button
                  key={e}
                  onClick={() => setActiveEnergy(e)}
                  className={`px-2.5 py-0.5 rounded-full capitalize text-[11px] transition-colors cursor-pointer ${
                    activeEnergy === e 
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/40" 
                      : "bg-neutral-900/40 hover:bg-neutral-800/40 text-neutral-500 border border-white/5"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Task Queue list */}
      <div className="space-y-4" id="task-list-wrapper">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">Active Campaign ({activeFiltered.length})</h2>
          <span className="text-xs text-neutral-500 font-mono">Tackle these before slippage occurs</span>
        </div>

        {activeFiltered.length === 0 ? (
          <div className="glass rounded-3xl p-8 text-center text-slate-400 text-sm">
            <Check className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="font-medium text-slate-300">Clean Campaign Board!</p>
            <p className="text-xs text-slate-500 mt-0.5">No active tasks match your filters. Add some above or adjust filters.</p>
          </div>
        ) : (
          <div className="space-y-3" id="active-tasks-queue">
            {activeFiltered.map((task) => {
              const isExpanded = expandedTaskId === task.id;
              const completedSubtasks = task.subtasks.filter(s => s.completed).length;
              const totalSubtasks = task.subtasks.length;
              const percentSub = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

              return (
                <div 
                  key={task.id}
                  className="glass rounded-2xl overflow-hidden transition-all hover:border-white/10"
                  id={`task-item-card-${task.id}`}
                >
                  {/* Top Bar with Main Toggle and Title */}
                  <div className="p-4 flex items-start gap-3">
                    <button 
                      onClick={() => toggleTaskCompletion(task)}
                      className="mt-0.5 text-neutral-500 hover:text-purple-400 transition-colors cursor-pointer shrink-0"
                      id={`toggle-task-${task.id}`}
                    >
                      <Square className="w-5 h-5" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs text-neutral-400 font-semibold">{task.category}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-mono font-bold ${
                          task.priority === "high" 
                            ? "bg-purple-950/60 border border-purple-800 text-purple-400" 
                            : task.priority === "medium"
                            ? "bg-orange-950/60 border border-orange-800 text-orange-400"
                            : "bg-neutral-900 border border-white/5 text-neutral-400"
                        }`}>
                          {task.priority} Priority
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-900 border border-white/5 text-neutral-400 font-mono">
                          ⚡ {task.energyRequired} energy
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-900 border border-white/5 text-neutral-400 font-mono">
                          ⏱️ {task.estimatedHours}h
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-neutral-200">
                        {task.title}
                      </h3>
                      
                      {/* Deadline Alert */}
                      <div className="flex items-center gap-1.5 text-neutral-500 text-[11px] mt-1.5">
                        <Calendar className="w-3.5 h-3.5 text-purple-500" />
                        <span>Deadline: <strong className="text-neutral-300">{task.dueDate}</strong></span>
                      </div>
                    </div>

                    {/* Action Panel Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectTask(task)}
                        title="Tackle in active focus mode"
                        className="p-1.5 bg-purple-950/30 border border-purple-900/40 hover:bg-purple-900/40 text-purple-400 hover:text-purple-300 rounded-lg transition-colors cursor-pointer"
                      >
                        <Clock className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                        className="p-1.5 hover:bg-white/5 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded AI breakdown and Subtask Checklist */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-white/5 bg-neutral-950/40 space-y-4">
                      {task.description && (
                        <div className="text-xs text-neutral-400 bg-neutral-900/40 p-3 rounded-xl border border-white/5 leading-relaxed">
                          {task.description}
                        </div>
                      )}

                      {/* AI Risk Analysis details */}
                      {task.aiRiskScore !== undefined && (
                        <div className="p-3 bg-purple-950/10 border border-purple-900/30 rounded-xl flex gap-2.5">
                          <AlertTriangle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                          <div className="text-[11px]">
                            <div className="font-semibold text-purple-300 flex items-center gap-1.5">
                              <span>Deadline Slip Threat Level: {task.aiRiskScore}%</span>
                              <span className="text-[9px] px-1.5 bg-purple-950 border border-purple-800 rounded font-mono uppercase">
                                {task.aiPriority?.replace("_", " ")}
                              </span>
                            </div>
                            <p className="text-neutral-300 mt-0.5 leading-relaxed">{task.aiRiskReason}</p>
                          </div>
                        </div>
                      )}

                      {/* Subtasks block */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold">
                            <CheckSquare className="w-4 h-4 text-purple-400" />
                            <span>Action Breakdown ({completedSubtasks}/{totalSubtasks})</span>
                          </div>

                          {totalSubtasks === 0 && (
                            <button
                              type="button"
                              onClick={() => onTriggerBreakdown(task.id)}
                              disabled={breakdownLoading === task.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-950/40 hover:bg-purple-900/40 border border-purple-800/60 text-purple-400 disabled:opacity-50 text-[10px] font-mono rounded-full font-medium cursor-pointer transition-colors"
                            >
                              <Brain className="w-3.5 h-3.5 text-purple-400" />
                              <span>{breakdownLoading === task.id ? "Analyzing..." : "Get AI Breakdown"}</span>
                            </button>
                          )}
                        </div>

                        {totalSubtasks > 0 ? (
                          <div className="space-y-2">
                            {/* Simple Progress Bar */}
                            <div className="w-full bg-neutral-900 rounded-full h-1 overflow-hidden">
                              <div 
                                className="ai-gradient h-1 rounded-full transition-all duration-300"
                                style={{ width: `${percentSub}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-1 gap-1.5 pt-1">
                              {task.subtasks.map((sub) => (
                                <div 
                                  key={sub.id}
                                  onClick={() => toggleSubtaskCompletion(task, sub.id)}
                                  className={`p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                                    sub.completed 
                                      ? "bg-neutral-950/30 border-transparent text-neutral-600 line-through" 
                                      : "bg-neutral-900/40 border-white/5 text-neutral-300 hover:border-white/10"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="shrink-0">
                                      {sub.completed ? (
                                        <CheckSquare className="w-4 h-4 text-purple-400" />
                                      ) : (
                                        <Square className="w-4 h-4 text-neutral-600" />
                                      )}
                                    </div>
                                    <span className="text-[11px] truncate">{sub.title}</span>
                                  </div>
                                  <span className="text-[9px] font-mono bg-neutral-950 text-neutral-500 px-2 py-0.5 rounded-full">
                                    ⏱️ {sub.estimatedMinutes}m
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center p-4 bg-neutral-900/20 border border-white/5 border-dashed rounded-2xl text-[11px] text-neutral-500">
                            No actionable subtasks configured yet. Use the **AI Breakdown** engine to establish a clean execution list.
                          </div>
                        )}
                      </div>

                      {/* Delete task footer */}
                      <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                        <span className="text-[10px] text-neutral-500 font-mono">ID: {task.id}</span>
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="flex items-center gap-1 text-[11px] text-orange-400 hover:text-orange-300 font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Deadline</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Completed Task Drawer */}
        {completedFiltered.length > 0 && (
          <div className="pt-4 border-t border-white/5 space-y-2">
            <h3 className="text-xs font-semibold text-neutral-500">Completed Campaigns ({completedFiltered.length})</h3>
            <div className="space-y-1.5 opacity-60 hover:opacity-100 transition-opacity">
              {completedFiltered.map((task) => (
                <div key={task.id} className="p-3 bg-neutral-950/50 border border-white/5 rounded-xl flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => toggleTaskCompletion(task)}
                      className="text-purple-400 hover:text-neutral-400 cursor-pointer"
                    >
                      <CheckSquare className="w-4.5 h-4.5 text-purple-400" />
                    </button>
                    <span className="text-xs text-neutral-400 line-through truncate max-w-[200px] sm:max-w-md">
                      {task.title}
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-neutral-500">
                    Done: {task.completedAt ? new Date(task.completedAt).toLocaleDateString() : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
