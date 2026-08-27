export const PRAYERS = ["Fajr", "Zuhr", "Asr", "Maghrib", "Isha"];

export const DEFAULT_TASKS = [
  { id: "t-python", name: "Python Study", durationMin: 120, priority: "high", notes: "", order: 0, category: "Python" },
  { id: "t-trading", name: "Trading", durationMin: 150, priority: "high", notes: "", order: 1, category: "Trading" },
  { id: "t-ai-course", name: "AI Course", durationMin: 90, priority: "medium", notes: "", order: 2, category: "AI Course" },
  { id: "t-ai-app", name: "AI App Development", durationMin: 60, priority: "medium", notes: "", order: 3, category: "AI App Development" },
];

export const DEFAULT_SETTINGS = {
  soundEnabled: true,
  notificationsEnabled: true,
  prayerRemindersEnabled: true,
  goalPeriod: "yearly", // '6month' | 'yearly'
  theme: "dark", // 'dark' | 'light'
};

export const ACHIEVEMENTS = [
  { id: "first-day", label: "First Productive Day", desc: "Complete your first task or prayer.", icon: "sparkle", category: "Milestone" },
  { id: "streak-7", label: "7-Day Streak", desc: "7 consecutive productive days.", icon: "flame", category: "Streak" },
  { id: "streak-30", label: "30-Day Streak", desc: "30 consecutive productive days.", icon: "flame", category: "Streak" },
  { id: "hours-python-100", label: "100 Hours of Python", desc: "Log 100 hours on Python Study.", icon: "code", category: "Hours" },
  { id: "hours-trading-100", label: "100 Hours of Trading", desc: "Log 100 hours on Trading.", icon: "chart", category: "Hours" },
  { id: "hours-ai-course-100", label: "100 Hours of AI Course", desc: "Log 100 hours on AI Course.", icon: "brain", category: "Hours" },
  { id: "hours-ai-app-100", label: "100 Hours of AI App Dev", desc: "Log 100 hours on AI App Development.", icon: "cpu", category: "Hours" },
  { id: "prayers-perfect-day", label: "All Five Prayers", desc: "Complete all five prayers in one day.", icon: "moon", category: "Prayer" },
  { id: "prayers-30-perfect", label: "30 Days of All Prayers", desc: "30 consecutive days, all five prayers.", icon: "moon", category: "Prayer" },
  { id: "perfect-day", label: "100% Productive Day", desc: "Complete every task and prayer in one day.", icon: "star", category: "Milestone" },
];

export const QUOTES = [
  "Discipline is choosing between what you want now and what you want most.",
  "Small daily improvements are the key to staggering long-term results.",
  "You don't have to be great to start, but you have to start to be great.",
  "The days are long, but the decades are short. Make today count.",
  "Consistency compounds. Show up, especially when it's boring.",
  "Focus on the next right action, not the whole mountain.",
  "What you do daily matters more than what you do occasionally.",
  "Progress, not perfection.",
  "Every completed task is a vote for the person you're becoming.",
  "Peace of mind begins with a well-ordered day.",
];

export function pickQuote(seed) {
  const idx = Math.abs(seed) % QUOTES.length;
  return QUOTES[idx];
}
