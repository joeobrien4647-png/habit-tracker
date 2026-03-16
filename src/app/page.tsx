"use client";

import { useState, useEffect, useCallback } from "react";

interface HabitData {
  id: string;
  name: string;
  completions: string[];
}

const STORAGE_KEY = "habits";

const DEFAULT_HABITS: HabitData[] = [
  { id: crypto.randomUUID(), name: "Exercise", completions: [] },
  { id: crypto.randomUUID(), name: "Read", completions: [] },
  { id: crypto.randomUUID(), name: "Code", completions: [] },
  { id: crypto.randomUUID(), name: "Meditate", completions: [] },
  { id: crypto.randomUUID(), name: "Journal", completions: [] },
];

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

function calcStreak(completions: string[]): number {
  const set = new Set(completions);
  let streak = 0;
  const d = new Date();

  while (true) {
    const key = d.toISOString().split("T")[0];
    if (set.has(key)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

function loadHabits(): HabitData[] {
  if (typeof window === "undefined") return DEFAULT_HABITS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HABITS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_HABITS;
  } catch {
    return DEFAULT_HABITS;
  }
}

export default function Home() {
  const [habits, setHabits] = useState<HabitData[]>([]);
  const [newHabit, setNewHabit] = useState("");
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setHabits(loadHabits());
    setMounted(true);
  }, []);

  const persist = useCallback((updated: HabitData[]) => {
    setHabits(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const toggleToday = useCallback(
    (id: string) => {
      const today = getToday();
      setAnimatingId(id);
      setTimeout(() => setAnimatingId(null), 200);

      const updated = habits.map((h) => {
        if (h.id !== id) return h;
        const has = h.completions.includes(today);
        return {
          ...h,
          completions: has
            ? h.completions.filter((d) => d !== today)
            : [...h.completions, today],
        };
      });
      persist(updated);
    },
    [habits, persist]
  );

  const addHabit = useCallback(() => {
    const trimmed = newHabit.trim();
    if (!trimmed) return;
    const habit: HabitData = {
      id: crypto.randomUUID(),
      name: trimmed,
      completions: [],
    };
    persist([...habits, habit]);
    setNewHabit("");
  }, [newHabit, habits, persist]);

  const removeHabit = useCallback(
    (id: string) => {
      persist(habits.filter((h) => h.id !== id));
    },
    [habits, persist]
  );

  const today = getToday();
  const last7 = getLast7Days();

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0a0a0f" }}>
        <div style={{ color: "#e4e4ef", opacity: 0.5 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen px-4 py-8 sm:px-6 lg:px-8"
      style={{ backgroundColor: "#0a0a0f" }}
    >
      <div className="mx-auto max-w-xl">
        <h1
          className="mb-8 text-3xl font-bold tracking-tight"
          style={{ color: "#e4e4ef" }}
        >
          Habits
        </h1>

        {/* Add habit form */}
        <div className="mb-6 flex gap-2">
          <input
            type="text"
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addHabit();
            }}
            placeholder="New habit..."
            className="flex-1 rounded-lg px-4 py-2 text-sm outline-none transition-colors focus:ring-2"
            style={{
              backgroundColor: "#12121a",
              border: "1px solid #2a2a3a",
              color: "#e4e4ef",
            }}
          />
          <button
            onClick={addHabit}
            className="rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:opacity-90"
            style={{
              backgroundColor: "#10b981",
              color: "#0a0a0f",
            }}
          >
            Add
          </button>
        </div>

        {/* Habit cards */}
        <div className="flex flex-col gap-3">
          {habits.map((habit) => {
            const done = habit.completions.includes(today);
            const streak = calcStreak(habit.completions);
            const isAnimating = animatingId === habit.id;

            return (
              <div
                key={habit.id}
                className="group relative rounded-xl p-4 transition-transform duration-200"
                style={{
                  backgroundColor: "#12121a",
                  border: "1px solid #2a2a3a",
                  transform: isAnimating ? "scale(1.05)" : "scale(1)",
                }}
              >
                {/* Remove button */}
                <button
                  onClick={() => removeHabit(habit.id)}
                  className="absolute right-3 top-3 rounded p-1 text-sm opacity-0 transition-opacity group-hover:opacity-100"
                  style={{ color: "#e4e4ef" }}
                  aria-label={`Remove ${habit.name}`}
                >
                  &times;
                </button>

                <div className="flex items-center justify-between gap-4">
                  {/* Left: name + streak */}
                  <div className="flex-1 min-w-0">
                    <div
                      className="text-base font-medium truncate"
                      style={{ color: "#e4e4ef" }}
                    >
                      {habit.name}
                    </div>
                    <div
                      className="mt-1 text-xs"
                      style={{ color: streak > 0 ? "#10b981" : "#6b7280" }}
                    >
                      {streak > 0
                        ? `${streak} day streak`
                        : "No streak"}
                    </div>
                  </div>

                  {/* Center: 7-day heatmap */}
                  <div className="flex gap-1">
                    {last7.map((day) => {
                      const completed = habit.completions.includes(day);
                      return (
                        <div
                          key={day}
                          className="rounded-sm"
                          style={{
                            width: 14,
                            height: 14,
                            backgroundColor: completed
                              ? "#10b981"
                              : "#2a2a3a",
                          }}
                          title={day}
                        />
                      );
                    })}
                  </div>

                  {/* Right: toggle button */}
                  <button
                    onClick={() => toggleToday(habit.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg transition-colors"
                    style={{
                      backgroundColor: done ? "#10b981" : "#2a2a3a",
                      color: done ? "#0a0a0f" : "#e4e4ef",
                    }}
                    aria-label={`Toggle ${habit.name}`}
                  >
                    {done ? "\u2713" : ""}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {habits.length === 0 && (
          <div
            className="mt-8 text-center text-sm"
            style={{ color: "#6b7280" }}
          >
            No habits yet. Add one above to get started.
          </div>
        )}
      </div>
    </div>
  );
}
