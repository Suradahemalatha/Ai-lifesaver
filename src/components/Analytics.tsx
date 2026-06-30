/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line
} from "recharts";
import { Task, FocusSession, DailyReflection } from "../types";
import { 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  BarChart2, 
  PieChart as PieIcon, 
  Activity,
  Flame,
  Zap,
  Award
} from "lucide-react";

interface AnalyticsProps {
  tasks: Task[];
  focusSessions: FocusSession[];
  dailyReflections: DailyReflection[];
}

export default function Analytics({
  tasks,
  focusSessions,
  dailyReflections
}: AnalyticsProps) {
  // 1. Process Weekly Focus Trend
  // Get last 7 days of dates
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split("T")[0];
  }).reverse();

  const weeklyFocusTrend = dates.map(date => {
    const matchedSessions = focusSessions.filter(s => s.startTime.startsWith(date));
    const minutes = matchedSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    
    // Format to short day representation (e.g. "Mon")
    const dateObj = new Date(date);
    const dayName = dateObj.toLocaleDateString("en-US", { weekday: "short" });
    
    return {
      day: dayName,
      minutes,
      date
    };
  });

  // 2. Process Category Distribution
  const categories = Array.from(new Set(tasks.map(t => t.category)));
  const categoryData = categories.map(cat => {
    const total = tasks.filter(t => t.category === cat).length;
    const completed = tasks.filter(t => t.category === cat && t.completed).length;
    return {
      name: cat || "General",
      value: total,
      completed,
      active: total - completed
    };
  });

  // Colors for Pie Charts
  const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  // 3. Focus Quality distribution
  const ratings = [1, 2, 3, 4, 5];
  const ratingsDistribution = ratings.map(r => {
    const count = focusSessions.filter(s => s.focusRating === r).length;
    return {
      rating: `Star ${r}`,
      count
    };
  });

  // Calculate high level summaries
  const totalCompletedTasks = tasks.filter(t => t.completed).length;
  const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const averageFocusRating = focusSessions.length > 0 
    ? (focusSessions.reduce((sum, s) => sum + s.focusRating, 0) / focusSessions.length).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-6" id="analytics-container">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="stats-dashboard-grid">
        <div className="glass rounded-3xl p-5 flex items-center gap-4" id="stats-card-focus">
          <div className="p-3 bg-purple-950/40 text-purple-400 border border-purple-900/40 rounded-full">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-wider">TOTAL FOCUS COMMITTED</div>
            <div className="text-xl font-bold text-slate-100">{totalFocusMinutes} mins</div>
            <p className="text-[10px] text-purple-400 mt-0.5">~{(totalFocusMinutes / 60).toFixed(1)} focus hours</p>
          </div>
        </div>

        <div className="glass rounded-3xl p-5 flex items-center gap-4" id="stats-card-comp">
          <div className="p-3 bg-indigo-950/40 text-indigo-400 border border-indigo-900/40 rounded-full">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-wider">CAMPAIGNS CONQUERED</div>
            <div className="text-xl font-bold text-slate-100">{totalCompletedTasks} Tasks</div>
            <p className="text-[10px] text-indigo-400 mt-0.5">
              {tasks.length > 0 ? `${Math.round((totalCompletedTasks / tasks.length) * 100)}% complete rate` : "No deadlines yet"}
            </p>
          </div>
        </div>

        <div className="glass rounded-3xl p-5 flex items-center gap-4" id="stats-card-rating">
          <div className="p-3 bg-orange-950/40 text-orange-500 border border-orange-900/40 rounded-full">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 font-mono tracking-wider">AVG COGNITIVE RATING</div>
            <div className="text-xl font-bold text-slate-100">{averageFocusRating} / 5.0</div>
            <p className="text-[10px] text-orange-400 mt-0.5">From {focusSessions.length} focus logs</p>
          </div>
        </div>
      </div>

      {/* Charts columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Focus Trend */}
        <div className="glass rounded-3xl p-5 space-y-4" id="weekly-focus-trend-box">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-purple-400" />
              <h3 className="text-sm font-sans font-semibold text-slate-200">Weekly Focus Commitment</h3>
            </div>
            <span className="text-[10px] text-neutral-500 font-mono">Focus mins per day</span>
          </div>

          <div className="h-60" id="weekly-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyFocusTrend} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#525252" fontSize={10} tickLine={false} />
                <YAxis stroke="#525252" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.05)", borderRadius: "16px" }}
                  labelStyle={{ color: "#a855f7", fontSize: "11px", fontWeight: "bold" }}
                  itemStyle={{ color: "#fff", fontSize: "11px" }}
                />
                <Area type="monotone" dataKey="minutes" name="Focus Mins" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#colorMinutes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category breakdown (Completed vs Active) */}
        <div className="glass rounded-3xl p-5 space-y-4" id="category-distribution-box">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4.5 h-4.5 text-indigo-400" />
              <h3 className="text-sm font-sans font-semibold text-slate-200">Category Allocation & Status</h3>
            </div>
            <span className="text-[10px] text-neutral-500 font-mono">Tasks distribution</span>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-neutral-500 text-xs">
              <span>No task category data available.</span>
            </div>
          ) : (
            <div className="h-60" id="category-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#525252" fontSize={10} tickLine={false} />
                  <YAxis stroke="#525252" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.05)", borderRadius: "16px" }}
                    itemStyle={{ fontSize: "11px", color: "#fff" }}
                  />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "10px", color: "#a3a3a3" }} />
                  <Bar dataKey="completed" name="Completed" fill="#a855f7" stackId="a" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="active" name="Active" fill="#6366f1" stackId="a" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Cognitive Focus Ratings Distribution */}
        <div className="glass rounded-3xl p-5 space-y-4" id="ratings-distribution-box">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4.5 h-4.5 text-orange-400" />
              <h3 className="text-sm font-sans font-semibold text-slate-200">Cognitive Focus Index</h3>
            </div>
            <span className="text-[10px] text-neutral-500 font-mono">Logs count per star</span>
          </div>

          <div className="h-60" id="ratings-chart-container">
            {focusSessions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-xs">
                <span>Start completing focus blocks to render analytics!</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingsDistribution} layout="vertical" margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis type="number" stroke="#525252" fontSize={10} tickLine={false} />
                  <YAxis type="category" dataKey="rating" stroke="#525252" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.05)", borderRadius: "16px" }}
                    itemStyle={{ color: "#a855f7", fontSize: "11px" }}
                  />
                  <Bar dataKey="count" name="Sessions logged" fill="#a855f7" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="glass rounded-3xl p-5 space-y-4" id="pie-distribution-box">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4.5 h-4.5 text-purple-400" />
              <h3 className="text-sm font-sans font-semibold text-slate-200">Campaign Allocation Ratio</h3>
            </div>
            <span className="text-[10px] text-neutral-500 font-mono">Category shares</span>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-neutral-500 text-xs">
              <span>No categories logged yet.</span>
            </div>
          ) : (
            <div className="h-60 flex flex-col justify-center" id="pie-chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.05)", borderRadius: "16px" }}
                    itemStyle={{ fontSize: "11px" }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: "10px", color: "#a3a3a3" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
