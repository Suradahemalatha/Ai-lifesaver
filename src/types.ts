/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  estimatedMinutes: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO String (YYYY-MM-DD)
  estimatedHours: number;
  completed: boolean;
  completedAt?: string;
  priority: 'high' | 'medium' | 'low';
  aiPriority?: 'urgent_intervention' | 'high_focus' | 'quick_win' | 'backlog';
  aiRiskScore?: number; // 0 - 100
  aiRiskReason?: string;
  energyRequired: 'high' | 'medium' | 'low';
  subtasks: Subtask[];
  category: string;
}

export interface FocusSession {
  id: string;
  taskId: string;
  taskTitle: string;
  subtaskId?: string;
  subtaskTitle?: string;
  startTime: string;
  durationMinutes: number;
  energyBefore: 'high' | 'medium' | 'low';
  energyAfter: 'high' | 'medium' | 'low';
  focusRating: number; // 1 to 5
}

export interface DailyReflection {
  id: string;
  date: string; // YYYY-MM-DD
  completedCount: number;
  focusMinutes: number;
  energyLevel: 'high' | 'medium' | 'low';
  rating: number; // 1 to 5
  blockers: string;
  aiFeedback: string;
}

export interface FocusPlanStep {
  taskId: string;
  taskTitle: string;
  subtaskId?: string;
  subtaskTitle?: string;
  duration: number; // Minutes
  description: string;
}

export interface FocusPlan {
  id: string;
  createdAt: string;
  availableMinutes: number;
  energyLevel: 'high' | 'medium' | 'low';
  steps: FocusPlanStep[];
  aiCoachingTip: string;
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  atRiskCount: number;
  focusMinutesToday: number;
  weeklyFocusTrend: { day: string; minutes: number }[];
  categoryDistribution: { category: string; count: number }[];
}
