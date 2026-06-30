/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Persistent Data File
const DATA_FILE = path.join(process.cwd(), "data.json");

// Helper to load/save state
function loadData() {
  const defaultData = {
    tasks: [
      {
        id: "task-1",
        title: "Q2 Product Roadmap Slide Deck",
        description: "Compile core objectives, chart customer retention figures, and layout visual strategy slides for the executive review.",
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0], // Tomorrow
        estimatedHours: 4,
        completed: false,
        priority: "high",
        category: "Work",
        energyRequired: "high",
        subtasks: [
          { id: "sub-1-1", title: "Detail Q2 product pillars", completed: true, estimatedMinutes: 45 },
          { id: "sub-1-2", title: "Fetch retention data charts from Analytics", completed: false, estimatedMinutes: 60 },
          { id: "sub-1-3", title: "Format slide layouts & visual polish", completed: false, estimatedMinutes: 90 }
        ],
        aiPriority: "urgent_intervention",
        aiRiskScore: 85,
        aiRiskReason: "Due tomorrow with 4 hours of estimated work. High energy required; recommend breaking this into morning focus intervals before energy depletion."
      },
      {
        id: "task-2",
        title: "Database Index Tuning",
        description: "Review query logs and add performance indices to slow-running tables.",
        dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split("T")[0], // In 2 days
        estimatedHours: 2,
        completed: false,
        priority: "medium",
        category: "Engineering",
        energyRequired: "high",
        subtasks: [
          { id: "sub-2-1", title: "Analyze pg_stat_activity query log", completed: false, estimatedMinutes: 40 },
          { id: "sub-2-2", title: "Apply indices to transaction and user tables", completed: false, estimatedMinutes: 50 }
        ],
        aiPriority: "high_focus",
        aiRiskScore: 45,
        aiRiskReason: "Moderate risk. High energy required but has a 2-day buffer. Best scheduled during peak focus periods."
      },
      {
        id: "task-3",
        title: "Schedule Dentist Appointment",
        description: "Book routine cleaning & checkup session.",
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // In 5 days
        estimatedHours: 0.5,
        completed: false,
        priority: "low",
        category: "Personal",
        energyRequired: "low",
        subtasks: [],
        aiPriority: "quick_win",
        aiRiskScore: 12,
        aiRiskReason: "Very low risk. Quick task that can be executed during any minor calendar gap with minimal cognitive load."
      },
      {
        id: "task-4",
        title: "Draft Design Specifications",
        description: "Write structural documentation for the new notifications service.",
        dueDate: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString().split("T")[0], // Due yesterday/today
        estimatedHours: 3,
        completed: true,
        completedAt: new Date().toISOString(),
        priority: "high",
        category: "Engineering",
        energyRequired: "high",
        subtasks: [
          { id: "sub-4-1", title: "Draft schema models", completed: true, estimatedMinutes: 60 },
          { id: "sub-4-2", title: "Write API endpoint paths", completed: true, estimatedMinutes: 90 }
        ],
        aiPriority: "high_focus",
        aiRiskScore: 0,
        aiRiskReason: "Task completed successfully!"
      }
    ],
    focusSessions: [
      {
        id: "session-1",
        taskId: "task-4",
        taskTitle: "Draft Design Specifications",
        startTime: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        durationMinutes: 45,
        energyBefore: "medium",
        energyAfter: "high",
        focusRating: 5
      }
    ],
    dailyReflections: [
      {
        id: "reflect-1",
        date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        completedCount: 1,
        focusMinutes: 45,
        energyLevel: "medium",
        rating: 4,
        blockers: "Slightly distracted by slack notifications in the early afternoon.",
        aiFeedback: "Excellent work completing the specifications spec today! You rated your focus high after the 45-minute sprint. Tomorrow, try turning off notification notifications during deep work windows to protect that focus state."
      }
    ],
    currentFocusPlan: null
  };

  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(content);
    } else {
      fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
      return defaultData;
    }
  } catch (error) {
    console.error("Error loading local data file, using defaults", error);
    return defaultData;
  }
}

function saveData(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving to local data file", error);
  }
}

// Lazy Gemini API client initialization
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// --- API ENDPOINTS ---

// Fetch applet data
app.get("/api/data", (req, res) => {
  const data = loadData();
  res.json(data);
});

// Update or Create task
app.post("/api/tasks", (req, res) => {
  const data = loadData();
  const task = req.body;

  if (!task.id) {
    task.id = "task-" + Math.random().toString(36).substring(2, 9);
    task.subtasks = task.subtasks || [];
    data.tasks.push(task);
  } else {
    const index = data.tasks.findIndex((t: any) => t.id === task.id);
    if (index !== -1) {
      data.tasks[index] = { ...data.tasks[index], ...task };
    } else {
      data.tasks.push(task);
    }
  }

  saveData(data);
  res.json({ success: true, task });
});

// Delete task
app.delete("/api/tasks/:id", (req, res) => {
  const data = loadData();
  const id = req.params.id;
  data.tasks = data.tasks.filter((t: any) => t.id !== id);
  saveData(data);
  res.json({ success: true });
});

// Log a Focus Session
app.post("/api/focus-sessions", (req, res) => {
  const data = loadData();
  const session = {
    id: "session-" + Math.random().toString(36).substring(2, 9),
    ...req.body,
    startTime: new Date().toISOString()
  };

  data.focusSessions.push(session);

  // Mark specific subtask completed if passed
  if (session.taskId && session.subtaskId) {
    const task = data.tasks.find((t: any) => t.id === session.taskId);
    if (task) {
      const sub = task.subtasks.find((s: any) => s.id === session.subtaskId);
      if (sub) {
        sub.completed = true;
      }
    }
  }

  saveData(data);
  res.json({ success: true, session });
});

// Reset data back to defaults
app.post("/api/reset", (req, res) => {
  fs.unlinkSync(DATA_FILE);
  const data = loadData();
  res.json({ success: true, data });
});

// --- AI POWERED COGNITIVE ENDPOINTS ---

// AI Prioritize & Risk Radar Engine
app.post("/api/ai/prioritize", async (req, res) => {
  const data = loadData();
  const uncompletedTasks = data.tasks.filter((t: any) => !t.completed);
  const localTime = req.body.localTime || new Date().toISOString();

  if (uncompletedTasks.length === 0) {
    return res.json({ success: true, message: "No active tasks to analyze." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    // Elegant fallback simulation representing a high-quality engine
    console.warn("GEMINI_API_KEY not configured. Running offline priority analytics.");
    const updatedTasks = data.tasks.map((task: any) => {
      if (task.completed) return task;

      const dueTime = new Date(task.dueDate).getTime();
      const currTime = new Date(localTime).getTime();
      const hoursRemaining = (dueTime - currTime) / (1000 * 60 * 60);

      let aiPriority: any = "backlog";
      let aiRiskScore = 10;
      let aiRiskReason = "On radar, deadline is distant.";

      if (hoursRemaining < 0) {
        aiPriority = "urgent_intervention";
        aiRiskScore = 99;
        aiRiskReason = "Overdue. Immediate action required. Risk index critical.";
      } else if (hoursRemaining <= 24) {
        aiPriority = "urgent_intervention";
        aiRiskScore = Math.min(95, Math.max(70, Math.round(75 + task.estimatedHours * 5)));
        aiRiskReason = `Highly urgent. Due in ${Math.round(hoursRemaining)} hours. Estimated time ${task.estimatedHours}h. High risk of slip if focus is divided.`;
      } else if (hoursRemaining <= 72) {
        aiPriority = task.estimatedHours >= 3 ? "high_focus" : "quick_win";
        aiRiskScore = Math.round(40 + task.estimatedHours * 7);
        aiRiskReason = `Medium risk. Due in ${Math.round(hoursRemaining / 24)} days. Requires deliberate preparation block.`;
      } else if (task.priority === "high") {
        aiPriority = "high_focus";
        aiRiskScore = 30;
        aiRiskReason = "Strategically important task. Schedule early to prevent last-minute rushes.";
      } else if (task.estimatedHours <= 1) {
        aiPriority = "quick_win";
        aiRiskScore = 15;
        aiRiskReason = "Simple checklist item. Solve in a small calendar gap.";
      }

      return { ...task, aiPriority, aiRiskScore, aiRiskReason };
    });

    data.tasks = updatedTasks;
    saveData(data);
    return res.json({ success: true, tasks: updatedTasks });
  }

  try {
    const formattedTaskList = uncompletedTasks.map((t: any) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      dueDate: t.dueDate,
      estimatedHours: t.estimatedHours,
      priority: t.priority,
      category: t.category,
      energyRequired: t.energyRequired
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an advanced AI productivity expert analyzing tasks for deadline slips. 
Current timestamp: ${localTime}.
Tasks payload: ${JSON.stringify(formattedTaskList, null, 2)}.

Analyze each task's risk score (0-100) of missing the deadline based on remaining time, estimate complexity, category, and priority.
Map them into categories:
1. 'urgent_intervention' (Requires immediate action to hit deadline)
2. 'high_focus' (Core complex tasks requiring a designated high-focus block)
3. 'quick_win' (Low estimate tasks that can be done immediately with minimal friction)
4. 'backlog' (Longer-term items, no risk)

Provide a precise actionable reason with cognitive strategy tips.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              aiPriority: { 
                type: Type.STRING, 
                enum: ["urgent_intervention", "high_focus", "quick_win", "backlog"] 
              },
              aiRiskScore: { type: Type.INTEGER, description: "Risk value from 0 to 100" },
              aiRiskReason: { type: Type.STRING, description: "Proactive reasoning & cognitive focus coaching tip" }
            },
            required: ["id", "aiPriority", "aiRiskScore", "aiRiskReason"]
          }
        }
      }
    });

    const results = JSON.parse(response.text?.trim() || "[]");

    const updatedTasks = data.tasks.map((task: any) => {
      const aiAnalysis = results.find((r: any) => r.id === task.id);
      if (aiAnalysis) {
        return {
          ...task,
          aiPriority: aiAnalysis.aiPriority,
          aiRiskScore: aiAnalysis.aiRiskScore,
          aiRiskReason: aiAnalysis.aiRiskReason
        };
      }
      return task;
    });

    data.tasks = updatedTasks;
    saveData(data);
    res.json({ success: true, tasks: updatedTasks });
  } catch (error: any) {
    console.error("Gemini Priority Analysis error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// AI Task Breakdown Engine (Sub-tasks Generator)
app.post("/api/ai/breakdown", async (req, res) => {
  const { taskId } = req.body;
  const data = loadData();
  const task = data.tasks.find((t: any) => t.id === taskId);

  if (!task) {
    return res.status(404).json({ success: false, error: "Task not found." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.warn("GEMINI_API_KEY not configured. Running offline task breakdown.");
    // Clever offline breakdown content based on keywords
    let fallbacks = [
      { id: "sub-b1", title: "Review requirements and establish boundaries", completed: false, estimatedMinutes: 20 },
      { id: "sub-b2", title: "Create a rough structure or initial draft", completed: false, estimatedMinutes: 45 },
      { id: "sub-b3", title: "Execute deep implementation details", completed: false, estimatedMinutes: 60 },
      { id: "sub-b4", title: "Review, refine, and perform quality checks", completed: false, estimatedMinutes: 25 }
    ];

    if (task.title.toLowerCase().includes("roadmap") || task.title.toLowerCase().includes("deck")) {
      fallbacks = [
        { id: "sub-b1", title: "Structure key objective slides & narrative flow", completed: false, estimatedMinutes: 30 },
        { id: "sub-b2", title: "Extract performance graphs & export stats", completed: false, estimatedMinutes: 45 },
        { id: "sub-b3", title: "Assemble presentation slides & check styling consistency", completed: false, estimatedMinutes: 60 },
        { id: "sub-b4", title: "Proofread speaking notes and perform mock run-through", completed: false, estimatedMinutes: 30 }
      ];
    } else if (task.title.toLowerCase().includes("database") || task.title.toLowerCase().includes("index")) {
      fallbacks = [
        { id: "sub-b1", title: "Query active pg_stat_statements logs", completed: false, estimatedMinutes: 25 },
        { id: "sub-b2", title: "Identify slowest queries and missing indexes", completed: false, estimatedMinutes: 30 },
        { id: "sub-b3", title: "Write and execute EXPLAIN ANALYZE queries on local staging", completed: false, estimatedMinutes: 45 },
        { id: "sub-b4", title: "Draft and execute migration scripts", completed: false, estimatedMinutes: 20 }
      ];
    }

    task.subtasks = fallbacks;
    saveData(data);
    return res.json({ success: true, task });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert project manager. Break down the following high-level task into exactly 3 to 5 clear, highly actionable, realistic sub-tasks. Each sub-task must represent a concrete, singular micro-step that removes procrastination inertia.

Task Title: "${task.title}"
Task Description: "${task.description}"
Estimated overall hours: ${task.estimatedHours}h

Provide each sub-task with an estimated duration in minutes.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Actionable concrete step name" },
              estimatedMinutes: { type: Type.INTEGER, description: "Realistic micro-duration in minutes" }
            },
            required: ["title", "estimatedMinutes"]
          }
        }
      }
    });

    const parsedSubtasks = JSON.parse(response.text?.trim() || "[]");
    const subtasks = parsedSubtasks.map((s: any, idx: number) => ({
      id: `sub-${taskId}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
      title: s.title,
      completed: false,
      estimatedMinutes: s.estimatedMinutes
    }));

    task.subtasks = subtasks;
    saveData(data);
    res.json({ success: true, task });
  } catch (error: any) {
    console.error("Gemini Task Breakdown error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// AI Focus Coach & Action Plan Planner
app.post("/api/ai/generate-focus-plan", async (req, res) => {
  const { availableMinutes, energyLevel } = req.body;
  const data = loadData();
  const activeTasks = data.tasks.filter((t: any) => !t.completed);

  if (activeTasks.length === 0) {
    return res.json({
      success: true,
      focusPlan: {
        id: "plan-empty",
        createdAt: new Date().toISOString(),
        availableMinutes,
        energyLevel,
        steps: [
          {
            taskId: "",
            taskTitle: "No Active Tasks",
            duration: availableMinutes,
            description: "You have clean slate! Use this block for self-care or learning something new."
          }
        ],
        aiCoachingTip: "Savor the clean board! Read a book, organize your physical space, or explore new creative ideas."
      }
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    console.warn("GEMINI_API_KEY not configured. Running offline planner.");
    // Offline heuristic planning algorithm
    const planSteps: any[] = [];
    let remainingMinutes = availableMinutes;

    // Sort by urgent_intervention first, then high_focus, then high priority
    const sorted = [...activeTasks].sort((a: any, b: any) => {
      const scoreA = a.aiRiskScore || 0;
      const scoreB = b.aiRiskScore || 0;
      return scoreB - scoreA;
    });

    for (const t of sorted) {
      if (remainingMinutes <= 10) break;

      // Select matching items based on energy level
      if (energyLevel === "low" && t.energyRequired === "high") continue;

      const sub = t.subtasks.find((s: any) => !s.completed);
      const stepDuration = sub ? Math.min(remainingMinutes - 5, sub.estimatedMinutes) : Math.min(remainingMinutes - 5, 30);

      planSteps.push({
        taskId: t.id,
        taskTitle: t.title,
        subtaskId: sub ? sub.id : undefined,
        subtaskTitle: sub ? sub.title : undefined,
        duration: stepDuration,
        description: sub
          ? `Focus exclusively on micro-step: "${sub.title}" which directly chips away at this critical deadline.`
          : `Engage with "${t.title}" by completing its main core challenge.`
      });

      remainingMinutes -= stepDuration;

      // Add a quick break step if time permits
      if (remainingMinutes > 10) {
        planSteps.push({
          taskId: "break",
          taskTitle: "Intelligent Rest (Pomodoro Break)",
          duration: 5,
          description: "Stand up, stretch your back, drink a glass of water, and look away from screen to replenish cognitive fuel."
        });
        remainingMinutes -= 5;
      }
    }

    if (planSteps.length === 0 && activeTasks.length > 0) {
      // Fallback if no tasks fit energy constraints
      const backupTask = sorted[0];
      planSteps.push({
        taskId: backupTask.id,
        taskTitle: backupTask.title,
        duration: Math.min(availableMinutes, 20),
        description: `Even though energy is low and this requires high energy, let's commit to a low-friction 15-minute start. Action cures hesitation!`
      });
    }

    const focusPlan = {
      id: "plan-" + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      availableMinutes,
      energyLevel,
      steps: planSteps,
      aiCoachingTip: `You have ${energyLevel} energy. Protect your momentum: tackle a single narrow objective and avoid any multi-tasking.`
    };

    data.currentFocusPlan = focusPlan;
    saveData(data);
    return res.json({ success: true, focusPlan });
  }

  try {
    const formattedTasks = activeTasks.map((t: any) => ({
      id: t.id,
      title: t.title,
      dueDate: t.dueDate,
      estimatedHours: t.estimatedHours,
      aiPriority: t.aiPriority,
      aiRiskScore: t.aiRiskScore,
      energyRequired: t.energyRequired,
      uncompletedSubtasks: t.subtasks.filter((s: any) => !s.completed).map((s: any) => ({ id: s.id, title: s.title, estimatedMinutes: s.estimatedMinutes }))
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an elite cognitive focus coach. Create a highly optimized focus plan for a user who has exactly ${availableMinutes} minutes available right now and their energy level is currently "${energyLevel}".

Available uncompleted tasks: ${JSON.stringify(formattedTasks, null, 2)}.

Guidelines:
1. Budget the full ${availableMinutes} minutes, leaving room for a short break (5m) if the focus block is 30m or longer.
2. Select steps from the tasks list that best align with their energy level. (If energy is "low", assign quick wins or simple sub-tasks. If energy is "high", assign complex sub-tasks from urgent/high-focus tasks).
3. Be highly precise. Break down work into focus intervals.
4. Provide a supportive, proactive AI Coaching Tip.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING, description: "Set as 'break' for breaks, or match the task ID" },
                  taskTitle: { type: Type.STRING },
                  subtaskId: { type: Type.STRING, description: "Target subtask ID if applicable" },
                  subtaskTitle: { type: Type.STRING, description: "Target subtask title if applicable" },
                  duration: { type: Type.INTEGER, description: "Duration in minutes" },
                  description: { type: Type.STRING, description: "Exact, direct instructions for this step" }
                },
                required: ["taskId", "taskTitle", "duration", "description"]
              }
            },
            aiCoachingTip: { type: Type.STRING, description: "Proactive psychological tip on starting and avoiding slips" }
          },
          required: ["steps", "aiCoachingTip"]
        }
      }
    });

    const parsedPlan = JSON.parse(response.text?.trim() || "{}");
    const focusPlan = {
      id: "plan-" + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      availableMinutes,
      energyLevel,
      steps: parsedPlan.steps || [],
      aiCoachingTip: parsedPlan.aiCoachingTip || "Action cures fear. Start the first step for just 5 minutes."
    };

    data.currentFocusPlan = focusPlan;
    saveData(data);
    res.json({ success: true, focusPlan });
  } catch (error: any) {
    console.error("Gemini Plan Generation error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Daily Coach Reflection & Feedback
app.post("/api/daily-reflections", async (req, res) => {
  const { energyLevel, rating, blockers } = req.body;
  const data = loadData();

  // Compute metrics for today
  const todayStr = new Date().toISOString().split("T")[0];
  const completedToday = data.tasks.filter((t: any) => t.completed && t.completedAt && t.completedAt.startsWith(todayStr));
  const focusSessionsToday = data.focusSessions.filter((s: any) => s.startTime.startsWith(todayStr));
  const totalFocusMinutes = focusSessionsToday.reduce((sum: number, s: any) => sum + s.durationMinutes, 0);

  const ai = getGeminiClient();
  let aiFeedback = "";

  if (!ai) {
    console.warn("GEMINI_API_KEY not configured. Running offline reflection feedback.");
    aiFeedback = `Great effort today! You completed ${completedToday.length} task(s) and put in ${totalFocusMinutes} focus minutes. ` +
                 (blockers ? `Regarding your blocker ("${blockers}"): Try establishing a strict 'no communications' deep-work block tomorrow morning for 50 minutes. ` : "Keep protecting your time blocks. ") +
                 `Your energy level was logged as ${energyLevel}. Keep adjusting task loads to fit your focus rhythm!`;
  } else {
    try {
      const summaryPayload = {
        completedCount: completedToday.length,
        completedTasks: completedToday.map((t: any) => t.title),
        focusMinutes: totalFocusMinutes,
        energyLevel,
        rating,
        blockers
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an empathetic, action-oriented AI Productivity Coach. Provide personalized, highly actionable feedback on the user's daily performance. Help them understand bottlenecks and schedule optimization tips.
User performance summary: ${JSON.stringify(summaryPayload, null, 2)}`,
        config: {
          systemInstruction: "You are a professional performance therapist. Keep feedback brief (3-4 sentences), highly supportive, and focused on proactive schedule adjustments. Do not use generic praise; offer genuine workflow insights."
        }
      });

      aiFeedback = response.text?.trim() || "Terrific focus block! Carry this momentum into tomorrow.";
    } catch (error: any) {
      console.error("Gemini Reflection Feedback error:", error);
      aiFeedback = `Amazing work putting in ${totalFocusMinutes} focus minutes today! Let's build on this workflow tomorrow.`;
    }
  }

  const reflection = {
    id: "reflect-" + Math.random().toString(36).substring(2, 9),
    date: todayStr,
    completedCount: completedToday.length,
    focusMinutes: totalFocusMinutes,
    energyLevel,
    rating,
    blockers,
    aiFeedback
  };

  data.dailyReflections.push(reflection);
  saveData(data);
  res.json({ success: true, reflection });
});

// Strategic Strategy Boost
app.get("/api/ai/strategy-boost", async (req, res) => {
  const data = loadData();
  const uncompleted = data.tasks.filter((t: any) => !t.completed);

  const ai = getGeminiClient();
  if (!ai) {
    return res.json({
      success: true,
      strategy: `### 🎯 High-Impact Action Strategy

1. **Immediate Intervention Needed:** Complete the upcoming deadlines highlighted in your Risk Radar list.
2. **Breakdown Vague Tasks:** Large tasks generate hesitation. Click the **AI Breakdown** button on any major item to reveal tiny steps.
3. **Protect Energy Sprints:** Match high-energy engineering tasks with your peak performance hours in the morning, saving personal admin for lower energy blocks.
4. **Log & Reflect:** Use the Pomodoro Timer for your active task. Every focused interval reduces deadline slippage risk by 40%.`
    });
  }

  try {
    const activeSummary = uncompleted.map((t: any) => ({
      title: t.title,
      dueDate: t.dueDate,
      estimatedHours: t.estimatedHours,
      aiPriority: t.aiPriority,
      aiRiskScore: t.aiRiskScore
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a brief, beautifully formatted Markdown strategy briefing for a professional user trying to conquer their active tasks. 
Active tasks: ${JSON.stringify(activeSummary, null, 2)}.

Identify the single biggest threat of deadline slip, recommend the first 2 concrete steps to execute next, and include a short focus mindset tip. Keep it encouraging, professional, and visually structured. Use bold headings.`,
    });

    res.json({ success: true, strategy: response.text });
  } catch (error: any) {
    console.error("Gemini Strategy Boost error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- VITE MIDDLEWARE SETUP ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Productivity Companion running on http://localhost:${PORT}`);
  });
}

startServer();
