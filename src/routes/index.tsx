import { useChat } from "@ai-sdk/react";
import { createFileRoute } from "@tanstack/react-router";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  CheckSquare,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Copy,
  CopyX,
  Download,
  Filter,
  Flame,
  ListTodo,
  Mail,
  Mic,
  MicOff,
  Newspaper,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Star,
  Sun,
  Sunrise,
  Ticket,
  Trash2,
  TriangleAlert,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
  type ToolPart,
} from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge as UIBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getOutfit, getAvailableOutfits, resolveCostume, type RewardCostume, type WeatherCostume } from "@/lib/assistant/outfit";
import { AivaMascot } from "@/components/aiva-mascot";
import { getWeatherScene } from "@/lib/assistant/weather-scene";
import { AivaActionContext } from "@/components/aiva-action-context";
import { getTaskView, TASK_FILTERS } from "@/lib/assistant/task-view";
import { OutfitPicker } from "@/components/outfit-picker";
import { CelebrationOverlay, playCelebration, RewardsCard, UnlockDialog, type Celebration } from "@/components/aiva-rewards";
import { dayKey, getNewWins, getProgress, getTaskXp, REWARDS, type Win } from "@/lib/assistant/rewards";

function CopyWordButton({ word }: { word: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${word}`}
      onClick={async () => { try { await navigator.clipboard.writeText(word); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } }}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-primary cursor-pointer">
      {copied ? <><CheckCircle2 className="size-3.5 text-primary" />Copied!</> : <Copy className="size-3.5" />}
    </button>
  );
}
import {
  createBadgeForWeek,
  formatTimeRemaining,
  getTaskAccountability,
  getWeekRangeLabel,
  getWeeklyStats,
  logTaskToGoogleDocs,
  MIN_WEEKLY_TASKS,
  TASK_TOOL_NAMES,
  type Badge,
  type Task,
} from "@/lib/assistant/tasks";
import { formatScreenTime, getTodayKey, type ScreenTimeData } from "@/lib/assistant/screentime";
import { DailyReminder, formatReminderRange, formatReminderDaysRecord } from "@/lib/assistant/reminders";
import { useCloudSync, type PracticeEntry } from "@/lib/assistant/use-cloud-sync";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { taskFilter?: string | undefined } =>
    typeof search["taskFilter"] === "string" ? { taskFilter: search["taskFilter"] } : {},
  head: () => ({
    meta: [
      { title: "AIVA — Your Personal Assistant" },
      {
        name: "description",
        content: "AIVA reads and sends your email, manages your calendar, briefs you on weather and news, and tracks your to-dos — by voice or text.",
      },
      { property: "og:title", content: "AIVA — Your Personal Assistant" },
      {
        property: "og:description",
        content: "Email summaries, calendar booking, a word of the day, weekly recaps and task tracking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MSG_KEY = "sage.messages.v1";
const TASK_KEY = "sage.tasks.v1";
const APPLIED_KEY = "sage.appliedTools.v1";
const MUTE_KEY = "aiva.muted.v1";
const BADGE_KEY = "sage.badges.v1";
const WINS_KEY = "aiva.wins.v1";
const CELEBRATION_SOUND_KEY = "aiva.celebrationSound.v1";
const SCREENTIME_KEY = "aiva.screentime.v1";
const CHAT_DATE_KEY = "aiva.chatDate.v1";
const REMINDER_KEY = "aiva.reminders.v1";
const WORD_KEY = "aiva.wordOfDay.v1";
const WORD_LOG_KEY = "aiva.wordLog.v1";
const PRACTICE_LOG_KEY = "aiva.practiceLog.v1";
const WATCHLIST_KEY = "aiva.watchlist.v2";

type CustomWatch = {
  id: string;
  name: string;
  term: string;
  scope: "both" | "subject" | "from" | "keywords";
  days: number;
};

type WordLogEntry = { word: string; date: string };

// One recorded articulation speech, kept in the word journal

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Short two-note chime, quiet enough not to drown out the speaker
function playChime() {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  const ctx = new Ctor();
  [880, 1175].forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.18;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
  window.setTimeout(() => void ctx.close(), 1000);
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Mood = "idle" | "listening" | "thinking" | "speaking" | "error" | "stressed";

function plainForSpeech(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`>|~-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type Recog = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

const QUICK = [
  { icon: Sunrise, label: "Today's briefing", prompt: "Give me my daily briefing." },
  { icon: Mail, label: "Parse unread email", prompt: "Read the full contents of my 5 most recent unread emails. For each, give me a short summary, key points and links, tasks and deadlines, and any event or invitation details. Do not add tasks or book events yet." },
  { icon: CalendarDays, label: "My next 7 days", prompt: "Give me my schedule for the next 7 days." },
  { icon: CalendarPlus, label: "Schedule my tasks", prompt: "Schedule my open tasks into free slots on my Google Calendar. Propose the slots first and wait for my confirmation before booking." },
  { icon: Ticket, label: "Berlin tech events", prompt: "Find upcoming Berlin AI, product management, startup, business and networking events from Luma and Meetup for the next 30 days. Include dates, venues and RSVP links; do not book anything yet." },
  { icon: BookOpen, label: "Word of the day", prompt: "Give me today's word of the day with definition and an example. Tell me to take 1 minute to research it before I speak about it for articulation practice." },
  { icon: Mic, label: "Articulation practice", prompt: "Give me a rich vocabulary word for articulation practice. Explain its definition and nuances, and tell me to take 1 minute to research it before I speak about it." },
];

const TOOL_META: Record<string, { label: string; icon: typeof Mail }> = {
  search_emails: { label: "Finding your email", icon: Mail },
  read_email_content: { label: "Parsing full email contents", icon: Mail },
  list_calendar_events: { label: "Checking your calendar", icon: CalendarDays },
  book_calendar_slot: { label: "Booking a calendar slot", icon: CalendarPlus },
  find_tech_events: { label: "Finding Berlin career events", icon: Ticket },
  prepare_event_with_travel: { label: "Planning your event and BVG journey", icon: CalendarPlus },
  plan_transit_route: { label: "Finding your BVG route", icon: CalendarPlus },
  list_tasks: { label: "Looking at your tasks", icon: ListTodo },
  add_task: { label: "Adding tasks", icon: Plus },
  update_task: { label: "Updating a task", icon: CheckSquare },
  remove_task: { label: "Removing a task", icon: Trash2 },
  delete_calendar_event: { label: "Cancelling an event", icon: Trash2 },
  send_email: { label: "Sending an email", icon: Send },
  get_weather: { label: "Checking the weather", icon: Sun },
  get_news: { label: "Reading the news", icon: Newspaper },
  get_word_of_the_day: { label: "Fetching the word of the day", icon: BookOpen },
};

type LiveWeather = {
  location: string;
  now: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windKmh: number;
    condition: string;
  };
};

function getWeatherIcon(condition?: string) {
  if (!condition) return Sun;
  const c = condition.toLowerCase();
  if (c.includes("rain") || c.includes("drizzle") || c.includes("shower")) return CloudRain;
  if (c.includes("snow")) return CloudSnow;
  if (c.includes("thunder") || c.includes("hail")) return CloudLightning;
  if (c.includes("fog")) return CloudFog;
  if (c.includes("cloud") || c.includes("overcast")) return Cloud;
  return Sun;
}

function Index() {
  const { taskFilter = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [taskFeedback, setTaskFeedback] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [reminders, setReminders] = useState<DailyReminder[]>([]);
  const [weatherData, setWeatherData] = useState<LiveWeather | null>(null);
  const [costumeChoice, setCostumeChoice] = useState(0);
  const [outfitPreference, setOutfitPreference] = useState<string | null>(null);
  const [berlinMonth, setBerlinMonth] = useState<number | undefined>(undefined);
  useEffect(() => {
    setCostumeChoice(Math.floor(Math.random() * 1000));
    setBerlinMonth(Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", month: "numeric" }).format(new Date())));
    try { setOutfitPreference(localStorage.getItem("aiva.outfitPreference.v1")); } catch { /* Offline storage unavailable. */ }
  }, []);
  const availableOutfits = weatherData ? getAvailableOutfits(weatherData.now.feelsLikeC, weatherData.now.condition, berlinMonth) : [];
  const [wins, setWins] = useState<Win[]>([]);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [celebrationSound, setCelebrationSound] = useState(true);
  const openTaskIdsRef = useRef<Set<string> | null>(null);
  const rewardsRef = useRef<HTMLDivElement>(null);
  const [clock, setClock] = useState(() => new Date());
  const progress = getProgress(wins, dayKey(clock));
  const unlockedCostumes = progress.unlocked.map(r => r.costume);
  const wornReward = unlockedCostumes.find(c => c === outfitPreference);
  const outfit = weatherData ? {
    ...getOutfit(weatherData.now.feelsLikeC, weatherData.now.condition),
    costume: wornReward ?? resolveCostume(availableOutfits, outfitPreference, costumeChoice),
  } : wornReward ? { tip: "", costume: wornReward } : null;
  const weatherScene = weatherData ? getWeatherScene(weatherData.now.condition, weatherData.now.windKmh) : null;
  function changeOutfit(value: WeatherCostume | RewardCostume | null) {
    setOutfitPreference(value);
    try {
      if (value) localStorage.setItem("aiva.outfitPreference.v1", value);
      else localStorage.removeItem("aiva.outfitPreference.v1");
    } catch { /* Selection still works without persistent storage. */ }
  }
  const [screenTime, setScreenTime] = useState<ScreenTimeData>({});
  const [offeredBadge, setOfferedBadge] = useState<Badge | null>(null);
  const [showBadgesDialog, setShowBadgesDialog] = useState(false);
  const [showRemindersDialog, setShowRemindersDialog] = useState(false);
  const [showCompletedDialog, setShowCompletedDialog] = useState(false);
  const [isTaskFormExpanded, setIsTaskFormExpanded] = useState(false);
  const [newReminderTitle, setNewReminderTitle] = useState("");
  const [newReminderStartDate, setNewReminderStartDate] = useState(() => getTodayKey());
  const [newReminderEndDate, setNewReminderEndDate] = useState(() => getTodayKey());
  const [loaded, setLoaded] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDue, setNewTaskDue] = useState("");
  const [newTaskTime, setNewTaskTime] = useState("");
  const [newTaskImportant, setNewTaskImportant] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    type: "move" | "delete" | "batch_move";
    task?: Task;
  } | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDue, setEditDue] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editImportant, setEditImportant] = useState(false);

  const [editingReminder, setEditingReminder] = useState<DailyReminder | null>(null);
  const [editRemTitle, setEditRemTitle] = useState("");
  const [editRemStartDate, setEditRemStartDate] = useState("");
  const [editRemEndDate, setEditRemEndDate] = useState("");
  const [input, setInput] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);
  const tasksRef = useRef<Task[]>([]);
  const remindersRef = useRef<DailyReminder[]>([]);
  const screenTimeRef = useRef<ScreenTimeData>({});
  const appliedRef = useRef<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  tasksRef.current = tasks;
  remindersRef.current = reminders;
  screenTimeRef.current = screenTime;

  const [researchTimer, setResearchTimer] = useState<number | null>(null);
  const [researchActive, setResearchActive] = useState(false);
  const [currentWord, setCurrentWord] = useState<string | null>(null);
  const [wordLog, setWordLog] = useState<WordLogEntry[]>([]);
  const [practiceLog, setPracticeLog] = useState<PracticeEntry[]>([]);
  const [recording, setRecording] = useState(false);
  const [recordText, setRecordText] = useState("");
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [lastPractice, setLastPractice] = useState<PracticeEntry | null>(null);
  const [practiceInDoc, setPracticeInDoc] = useState(false);
  const recordingRef = useRef(false);

  const [customWatches, setCustomWatches] = useState<CustomWatch[]>([]);
  const [showEmailFilterDialog, setShowEmailFilterDialog] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [filterScope, setFilterScope] = useState<"both" | "subject" | "from">("both");
  const [filterDays, setFilterDays] = useState<number>(30);
  const [filterOnlyUnread, setFilterOnlyUnread] = useState(false);
  const [saveToWatchlist, setSaveToWatchlist] = useState(true);
  const [parseMode, setParseMode] = useState<"latest" | "subject" | "from" | "keywords">("latest");
  const [parseInput, setParseInput] = useState("");

  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recogRef = useRef<Recog | null>(null);
  const micActiveRef = useRef(false);
  const spokenRef = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { messages, sendMessage, status, stop, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages: msgs }) => ({
        body: {
          messages: msgs,
          tasks: tasksRef.current,
          reminders: remindersRef.current,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          now: new Date().toISOString(),
          screenTimeToday: formatScreenTime(screenTimeRef.current[getTodayKey()] || 0),
        },
      }),
    }),
    onError: (e) => setErrorText(e.message || "Something went wrong."),
  });

  // Load saved state after mount (chat history auto-resets on a new day)
  useEffect(() => {
    try {
      const todayStr = getTodayKey();
      const lastChatDate = localStorage.getItem(CHAT_DATE_KEY);

      if (lastChatDate && lastChatDate !== todayStr) {
        // A new day has started: clear previous day's chat history
        localStorage.removeItem(MSG_KEY);
        localStorage.setItem(CHAT_DATE_KEY, todayStr);
        setMessages([]);
      } else {
        localStorage.setItem(CHAT_DATE_KEY, todayStr);
        const m = localStorage.getItem(MSG_KEY);
        if (m) setMessages(JSON.parse(m) as UIMessage[]);
      }

      const t = localStorage.getItem(TASK_KEY);
      if (t) setTasks(JSON.parse(t) as Task[]);
      const b = localStorage.getItem(BADGE_KEY);
      if (b) setBadges(JSON.parse(b) as Badge[]);
      const wn = localStorage.getItem(WINS_KEY);
      if (wn) setWins(JSON.parse(wn) as Win[]);
      setCelebrationSound(localStorage.getItem(CELEBRATION_SOUND_KEY) !== "0");
      const r = localStorage.getItem(REMINDER_KEY);
      if (r) setReminders(JSON.parse(r) as DailyReminder[]);
      const w = localStorage.getItem(WORD_KEY);
      if (w) {
        const parsedW = JSON.parse(w) as { word?: string; date?: string };
        if (parsedW.date === todayStr && parsedW.word) setCurrentWord(parsedW.word);
      }
      const wl = localStorage.getItem(WORD_LOG_KEY);
      if (wl) setWordLog(JSON.parse(wl) as WordLogEntry[]);
      const pl = localStorage.getItem(PRACTICE_LOG_KEY);
      if (pl) setPracticeLog(JSON.parse(pl) as PracticeEntry[]);
      const st = localStorage.getItem(SCREENTIME_KEY);
      if (st) setScreenTime(JSON.parse(st) as ScreenTimeData);
      const a = localStorage.getItem(APPLIED_KEY);
      if (a) appliedRef.current = new Set(JSON.parse(a) as string[]);
      const sw = localStorage.getItem(WATCHLIST_KEY);
      if (sw) setCustomWatches(JSON.parse(sw) as CustomWatch[]);
      setMuted(localStorage.getItem(MUTE_KEY) !== "0");

    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
    textareaRef.current?.focus();
  }, [setMessages]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(customWatches));
  }, [customWatches, loaded]);

  // Local copy for offline use; cross-device sync handled by useCloudSync
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
    localStorage.setItem(REMINDER_KEY, JSON.stringify(reminders));
  }, [tasks, reminders, loaded]);

  const cloud = useCloudSync({ loaded, tasks, reminders, practiceLog, wins, setTasks, setReminders, setPracticeLog, setWins });
  // Keep this browser's copy of the speeches in step with whatever sync brings in
  useEffect(() => {
    if (loaded) localStorage.setItem(PRACTICE_LOG_KEY, JSON.stringify(practiceLog));
  }, [practiceLog, loaded]);

  useEffect(() => {
    if (loaded) localStorage.setItem(WINS_KEY, JSON.stringify(wins));
  }, [wins, loaded]);

  // Pay out every finished to-do, however it was finished (tick, chat or another device); celebrate only what was finished just now, here.
  useEffect(() => {
    if (!loaded) return;
    const wasOpen = openTaskIdsRef.current;
    openTaskIdsRef.current = new Set(tasks.filter((t) => !t.done).map((t) => t.id));
    const fresh = getNewWins(tasks, wins);
    if (fresh.length === 0) return;
    const now = new Date();
    const next = [...wins, ...fresh];
    setWins(next);

    const justNow = fresh.filter((w) => {
      const at = tasks.find((t) => t.id === w.id)?.completedAt;
      return wasOpen?.has(w.id) && at && Math.abs(now.getTime() - new Date(at).getTime()) < 60_000;
    });
    if (justNow.length === 0) return;
    const before = getProgress(wins, dayKey(now));
    const after = getProgress(next, dayKey(now));
    const unlocked = after.unlocked.filter((r) => !before.unlocked.includes(r));
    const levelled = after.level > before.level;
    const view = getTaskView(tasks, "All", now);
    const dayDone = justNow.some((w) => tasks.find((t) => t.id === w.id)?.due === dayKey(now)) && view.todayDone === view.todayTotal && view.counts.Overdue === 0;
    const xp = justNow.reduce((sum, w) => sum + w.xp, 0);
    const headline = levelled ? `Level ${after.level}!` : dayDone ? "Today’s list is done!" : !before.doneToday ? `${after.streak}-day streak!` : "Nice one!";
    const detail = levelled || !after.next ? `${after.xp} XP earned so far` : `${after.levelSize - after.levelXp} XP to level ${after.level + 1}`;
    const big = levelled || dayDone || unlocked.length > 0;
    setTaskFeedback(`+${xp} XP. ${headline} ${detail}.`);
    setCelebration({ key: now.getTime(), xp, headline, detail, unlocked, big });
    if (localStorage.getItem(CELEBRATION_SOUND_KEY) !== "0") playCelebration(big);
  }, [tasks, wins, loaded]);

  useEffect(() => {
    // An unlocked outfit waits for the user; everything else clears itself.
    if (!celebration || celebration.unlocked.length > 0) return;
    const timer = window.setTimeout(() => setCelebration(null), 3000);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  const changeCelebrationSound = (on: boolean) => {
    setCelebrationSound(on);
    localStorage.setItem(CELEBRATION_SOUND_KEY, on ? "1" : "0");
    if (on) playCelebration(false);
  };

  useEffect(() => {
    if (loaded) localStorage.setItem(BADGE_KEY, JSON.stringify(badges));
  }, [badges, loaded]);

  useEffect(() => {
    if (loaded && currentWord) {
      const today = getTodayKey();
      localStorage.setItem(WORD_KEY, JSON.stringify({ word: currentWord, date: today }));
      // Word journal: keep only one word per day
      setWordLog((prev) => {
        if (prev.some((e) => e.date === today)) return prev;
        const next = [...prev, { word: currentWord, date: today }];
        localStorage.setItem(WORD_LOG_KEY, JSON.stringify(next));
        return next;
      });
    }
  }, [currentWord, loaded]);

  const downloadWordLog = () => {
    // Word opens an HTML file saved as .doc, so no document library is needed
    const dates = Array.from(new Set([...wordLog.map((e) => e.date), ...practiceLog.map((e) => e.date)])).sort().reverse();
    const days = dates.map((date) => {
      const heading = new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const word = wordLog.find((e) => e.date === date)?.word;
      const speeches = practiceLog.filter((e) => e.date === date);
      const body = speeches.length
        ? speeches
            .map(
              (e) =>
                `<p><b>${escapeHtml(e.word)}</b> — spoken at ${e.time} (${formatDuration(e.seconds)})</p><p>${escapeHtml(e.speech)}</p>`,
            )
            .join("")
        : "<p><i>No speech recorded.</i></p>";
      return `<h2>${escapeHtml(heading)}</h2>${word ? `<p>Word of the day: <b>${escapeHtml(word)}</b></p>` : ""}${body}`;
    });
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>AIVA Word of the Day Journal</title></head><body style="font-family:Calibri,Arial,sans-serif"><h1>AIVA — Word of the Day Journal</h1>${days.join("")}</body></html>`;
    const blob = new Blob(["﻿", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AIVA-Word-Journal.doc";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Track active in-app screen time
  useEffect(() => {
    if (!loaded) return;
    const interval = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && document.hasFocus()) {
        const todayKey = getTodayKey();
        setScreenTime((prev) => {
          const updated = { ...prev, [todayKey]: (prev[todayKey] || 0) + 1 };
          localStorage.setItem(SCREENTIME_KEY, JSON.stringify(updated));
          return updated;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loaded]);

  const WEATHER_CACHE_KEY = "aiva.weatherCache.v1";

  const fetchLiveWeather = async (city = "Berlin") => {
    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      if (res.ok) {
        const data = (await res.json()) as LiveWeather;
        if (data?.now) {
          setWeatherData(data);
          localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
          return;
        }
      }
    } catch {
      /* ignore server error and try fallback */
    }

    // Direct client-side Open-Meteo fallback
    try {
      const gRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`);
      const gData = await gRes.json();
      const loc = gData.results?.[0];
      if (loc) {
        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`
        );
        const wData = await wRes.json();
        if (wData?.current) {
          const WMO: Record<number, string> = {
            0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
            51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
            71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
            95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
          };
          const fallbackData: LiveWeather = {
            location: `${loc.name}, ${loc.country}`,
            now: {
              tempC: wData.current.temperature_2m,
              feelsLikeC: wData.current.apparent_temperature,
              humidity: wData.current.relative_humidity_2m,
              windKmh: wData.current.wind_speed_10m,
              condition: WMO[wData.current.weather_code] ?? "Clear",
            },
          };
          setWeatherData(fallbackData);
          localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(fallbackData));
        }
      }
    } catch (err) {
      console.error("Direct Open-Meteo weather fetch error:", err);
    }
  };

  // Fetch live weather data automatically on load & from cache
  useEffect(() => {
    try {
      const cached = localStorage.getItem(WEATHER_CACHE_KEY);
      if (cached) setWeatherData(JSON.parse(cached));
    } catch {
      /* ignore */
    }

    fetchLiveWeather();
    const interval = window.setInterval(() => fetchLiveWeather(), 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  const weeklyStats = getWeeklyStats(tasks, clock);

  // Offer badge when all 10+ tasks for the week are completed
  useEffect(() => {
    if (!loaded) return;
    const stats = getWeeklyStats(tasks, clock);
    if (stats.isComplete) {
      const alreadyEarned = badges.some((b) => b.weekKey === stats.weekKey);
      if (!alreadyEarned && offeredBadge?.weekKey !== stats.weekKey) {
        setOfferedBadge(createBadgeForWeek(stats.weekKey, stats.total));
      }
    }
  }, [tasks, loaded, badges, clock, offeredBadge]);

  const claimBadge = () => {
    if (!offeredBadge) return;
    setBadges((prev) => {
      if (prev.some((b) => b.weekKey === offeredBadge.weekKey)) return prev;
      return [offeredBadge, ...prev];
    });
    setOfferedBadge(null);
  };

  const start1MinResearch = (word?: string) => {
    if (word) setCurrentWord(word);
    setResearchTimer(60);
    setResearchActive(true);
  };

  const fetchWordDirectly = async () => {
    try {
      const res = await fetch("/api/word");
      if (res.ok) {
        const data = (await res.json()) as { word?: string };
        if (data?.word) {
          setCurrentWord(data.word);
          return;
        }
      }
    } catch {
      /* ignore fallback */
    }
    send("Give me a word from the Merriam-Webster API for articulation practice.");
  };

  useEffect(() => {
    if (!researchActive || researchTimer === null) return;
    if (researchTimer <= 0) {
      setResearchActive(false);
      return;
    }
    const interval = window.setInterval(() => {
      setResearchTimer((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [researchActive, researchTimer]);

  // Persist chat and apply task changes / research timers made by the assistant
  useEffect(() => {
    if (!loaded) return;
    let latest: Task[] | null = null;
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      for (const part of msg.parts) {
        if (!part.type.startsWith("tool-")) continue;
        const p = part as ToolPart & { toolCallId: string; output?: { tasks?: Task[]; word?: string } };
        const name = part.type.slice(5);
        if (
          (TASK_TOOL_NAMES as readonly string[]).includes(name) &&
          p.state === "output-available" &&
          !appliedRef.current.has(p.toolCallId) &&
          p.output?.tasks
        ) {
          appliedRef.current.add(p.toolCallId);
          if (name !== "list_tasks") latest = p.output.tasks;
        }
        if (
          name === "get_word_of_the_day" &&
          p.state === "output-available" &&
          !appliedRef.current.has(p.toolCallId)
        ) {
          appliedRef.current.add(p.toolCallId);
          if (p.output?.word) {
            start1MinResearch(p.output.word);
          }
        }
      }
    }
    if (latest) {
      setTasks(latest);
      localStorage.setItem(APPLIED_KEY, JSON.stringify([...appliedRef.current]));
    }
    if (status === "ready" || status === "error") {
      localStorage.setItem(MSG_KEY, JSON.stringify(messages));
      textareaRef.current?.focus();
    }
  }, [messages, status, loaded]);

  const busy = status === "submitted" || status === "streaming";
  const accountability = getTaskAccountability(tasks, clock);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const stopVoice = () => {
    if (typeof window !== "undefined") {
      window.speechSynthesis?.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeaking(false);
  };

  const speakText = (rawText: string) => {
    stopVoice();
    const text = plainForSpeech(rawText);
    if (!text || typeof window === "undefined") return;

    const speakWithBrowserVoice = () => {
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const v =
        voices.find((x) => /female|samantha|zira|google uk english female|aria|jenny/i.test(x.name)) ??
        voices.find((x) => x.lang.startsWith("en"));
      if (v) u.voice = v;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    };

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) throw new Error(`tts ${res.status}`);
        if (!(res.headers.get("Content-Type") ?? "").includes("audio")) {
          throw new Error("tts fallback");
        }
        const blob = await res.blob();
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onplay = () => setSpeaking(true);
        audio.onended = () => {
          setSpeaking(false);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setSpeaking(false);
          URL.revokeObjectURL(url);
        };
        await audio.play();
      } catch {
        if (!cancelled) speakWithBrowserVoice();
      }
    })();
  };

  // Speak finished assistant replies only when auto-voice is unmuted
  useEffect(() => {
    if (!loaded || status !== "ready" || muted) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || spokenRef.current.has(last.id)) return;
    spokenRef.current.add(last.id);
    const text = last.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ");
    if (text) speakText(text);
  }, [messages, status, loaded, muted]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    if (next) {
      stopVoice();
    }
  };

  const toggleMic = () => {
    if (recording) return;
    if (micActiveRef.current || listening) {
      // Only a second click on the mic ends listening and sends what was said
      micActiveRef.current = false;
      recogRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Recog; webkitSpeechRecognition?: new () => Recog };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setErrorText("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    window.speechSynthesis?.cancel();
    let committed = "";
    let fatal = false;

    const listen = () => {
      const r = new Ctor();
      r.lang = navigator.language || "en-US";
      r.interimResults = true;
      r.continuous = true;
      let sessionText = "";
      r.onresult = (e) => {
        let t = "";
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i]!;
          t += `${res[0]?.transcript ?? ""}${res.isFinal ? " " : ""}`;
        }
        sessionText = t;
        setInput(`${committed}${t}`);
      };
      r.onerror = (e) => {
        // Silence is not a failure; anything else (blocked mic, network) ends listening
        if (e.error !== "no-speech") fatal = true;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setErrorText("AIVA can't use your microphone. Allow microphone access for this site and try again.");
        }
      };
      r.onend = () => {
        committed += sessionText;
        // The browser ends a session after a pause; keep listening until the mic is clicked again
        if (micActiveRef.current && !fatal) {
          listen();
          return;
        }
        micActiveRef.current = false;
        setListening(false);
        if (committed.trim()) send(committed.trim());
      };
      recogRef.current = r;
      r.start();
    };

    micActiveRef.current = true;
    setListening(true);
    listen();
  };

  // Record a full articulation speech: keeps listening through pauses until stopped, then saves it to the journal
  const startRecording = () => {
    if (recordingRef.current) return;
    const word = currentWord;
    if (!word) return;
    const w = window as unknown as { SpeechRecognition?: new () => Recog; webkitSpeechRecognition?: new () => Recog };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setErrorText("Voice recording isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (listening) {
      micActiveRef.current = false;
      recogRef.current?.stop();
    }
    window.speechSynthesis?.cancel();
    stopVoice();
    const startedAt = Date.now();
    let committed = "";
    let blocked = false;

    const finish = () => {
      setRecording(false);
      const speech = committed.trim();
      if (!speech) {
        setErrorText(
          blocked
            ? "AIVA can't use your microphone. Allow microphone access for this site and try again."
            : "I didn't catch any speech, so nothing was saved. Try recording again.",
        );
        return;
      }
      const now = new Date();
      const entry: PracticeEntry = {
        id: crypto.randomUUID(),
        date: getTodayKey(),
        time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        word,
        speech,
        seconds: Math.round((Date.now() - startedAt) / 1000),
      };
      setPracticeLog((prev) => {
        const next = [...prev, entry];
        localStorage.setItem(PRACTICE_LOG_KEY, JSON.stringify(next));
        return next;
      });
      setLastPractice(entry);
      // Also append it to the Google Doc when one is connected on the server
      fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, speech, date: `${entry.date} ${entry.time}` }),
      })
        .then((res) => res.json() as Promise<{ sentToDoc?: boolean }>)
        .then((data) => setPracticeInDoc(!!data.sentToDoc))
        .catch(() => setPracticeInDoc(false));
    };

    const listen = () => {
      const r = new Ctor();
      r.lang = navigator.language || "en-US";
      r.interimResults = true;
      r.continuous = true;
      let sessionFinal = "";
      r.onresult = (e) => {
        let finals = "";
        let interim = "";
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i]!;
          if (res.isFinal) finals += `${res[0]?.transcript ?? ""} `;
          else interim += res[0]?.transcript ?? "";
        }
        sessionFinal = finals;
        setRecordText(`${committed}${finals}${interim}`);
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") blocked = true;
      };
      r.onend = () => {
        committed += sessionFinal;
        // The browser ends a session after a pause; keep going until the user stops
        if (recordingRef.current && !blocked) listen();
        else {
          recordingRef.current = false;
          finish();
        }
      };
      recogRef.current = r;
      r.start();
    };

    recordingRef.current = true;
    setErrorText(null);
    setLastPractice(null);
    setPracticeInDoc(false);
    setRecordText("");
    setRecordSeconds(0);
    setRecording(true);
    listen();
  };

  const stopRecording = () => {
    recordingRef.current = false;
    recogRef.current?.stop();
  };

  useEffect(() => {
    if (!recording) return;
    const interval = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(interval);
  }, [recording]);

  // Chime once when the speech reaches one minute
  useEffect(() => {
    if (recording && recordSeconds === 60) playChime();
  }, [recording, recordSeconds]);

  const mood: Mood = listening
    ? "listening"
    : busy
      ? "thinking"
      : speaking
        ? "speaking"
        : errorText
          ? "error"
          : accountability.meltdown ? "stressed" : "idle";
  const moodClass = {
    idle: "mascot-live",
    listening: "mascot-listening",
    thinking: "mascot-thinking",
    speaking: "mascot-speaking",
    error: "mascot-error",
    stressed: "mascot-meltdown",
  }[mood];
  const moodLabel = {
    idle: "Ready",
    listening: "Listening…",
    thinking: "Thinking…",
    speaking: "Speaking…",
    error: "Something went wrong",
    stressed: accountability.overdue.length ? `${accountability.overdue.length} overdue · AIVA is stressed` : "AIVA is stressed",
  }[mood];

  const send = (text: string) => {
    if (!text.trim() || busy) return;
    setErrorText(null);
    sendMessage({ text });
    setInput("");
    textareaRef.current?.focus();
  };

  const runCustomEmailScan = (
    term: string,
    scope: "both" | "subject" | "from" | "keywords",
    days: number,
    unreadOnly: boolean,
    savedName?: string,
    pinToWatchlist = saveToWatchlist,
  ) => {
    if (!term.trim()) return;
    const scopeDesc =
      scope === "subject"
        ? `in the subject line`
        : scope === "from"
        ? `from sender name or email address`
        : scope === "keywords" ? `anywhere in the message body` : `in the subject line or sender name`;
    const timeDesc = days > 0 ? `within the last ${days} days` : `all time`;
    const unreadDesc = unreadOnly ? ` (unread only)` : ``;

    if (pinToWatchlist && !savedName) {
      const newWatch: CustomWatch = {
        id: `watch_${Date.now()}`,
        name: term.trim(),
        term: term.trim(),
        scope,
        days,
      };
      setCustomWatches((prev) => [
        ...prev.filter((w) => w.term.toLowerCase() !== term.trim().toLowerCase()),
        newWatch,
      ]);
    }

    const gmailQuery = scope === "subject" ? `subject:"${term.trim()}"` : scope === "from" ? `from:${term.trim()}` : `"${term.trim()}"`;
    send(
      `Use the Gmail search query ${gmailQuery}. Search matching emails ${scopeDesc} ${timeDesc}${unreadDesc}. Read the full contents of up to 5 matching emails. Group the results into Summary & Key Points, Tasks & Deadlines, and Events & Invitations.`
    );
    setShowEmailFilterDialog(false);
    setFilterQuery("");
  };

  const runLatestEmailScan = () => {
    send("Read the full contents of my 5 most recent unread emails. Group the results into Summary & Key Points, Tasks & Deadlines, and Events & Invitations.");
  };

  const removeCustomWatch = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomWatches((prev) => prev.filter((w) => w.id !== id));
  };

  const addManualTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    setTasks((t) => [
      ...t,
      {
        id: crypto.randomUUID(),
        title: newTask.trim(),
        description: newTaskDesc.trim() || null,
        done: false,
        due: newTaskDue.trim() || null,
        time: newTaskTime.trim() || null,
        important: newTaskImportant,
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewTask("");
    setNewTaskDesc("");
    setNewTaskDue("");
    setNewTaskTime("");
    setNewTaskImportant(false);
  };

  const addDailyReminder = (e: FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim()) return;
    setReminders((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: newReminderTitle.trim(),
        startDate: newReminderStartDate || null,
        endDate: newReminderEndDate || null,
        enabled: true,
        completedCount: 0,
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewReminderTitle("");
    setNewReminderStartDate(getTodayKey());
    setNewReminderEndDate(getTodayKey());
  };

  const toggleReminderEnabled = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const completeDailyReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextCount = (r.completedCount || 0) + 1;
        const updated = {
          ...r,
          completedCount: nextCount,
          lastCompletedAt: new Date().toISOString(),
        };
        logTaskToGoogleDocs({
          id: r.id,
          title: `[Task] ${r.title} (${nextCount} days completed)`,
          done: true,
          due: r.endDate || null,
          description: `Task completed for ${nextCount} days. Range: ${formatReminderRange(r.startDate, r.endDate)}`,
          createdAt: r.createdAt,
          completedAt: new Date().toISOString(),
          completedOnTime: true,
        }).catch(console.error);
        return updated;
      })
    );
  };

  const toggleTaskImportant = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTasks((all) =>
      all.map((t) => (t.id === id ? { ...t, important: !t.important } : t))
    );
  };

  const openEditTask = (t: Task) => {
    setEditingTask(t);
    setEditTitle(t.title);
    setEditDesc(t.description || "");
    setEditDue(t.due || "");
    setEditTime(t.time || "");
    setEditImportant(!!t.important);
  };

  const saveEditedTask = (e: FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    setTasks((all) =>
      all.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              title: editTitle.trim(),
              description: editDesc.trim() || null,
              due: editDue.trim() || null,
              time: editTime.trim() || null,
              important: editImportant,
            }
          : t,
      ),
    );
    setEditingTask(null);
  };

  const openEditReminder = (r: DailyReminder) => {
    setEditingReminder(r);
    setEditRemTitle(r.title);
    setEditRemStartDate(r.startDate || "");
    setEditRemEndDate(r.endDate || "");
  };

  const saveEditedReminder = (e: FormEvent) => {
    e.preventDefault();
    if (!editingReminder || !editRemTitle.trim()) return;
    setReminders((all) =>
      all.map((r) =>
        r.id === editingReminder.id
          ? {
              ...r,
              title: editRemTitle.trim(),
              startDate: editRemStartDate || null,
              endDate: editRemEndDate || null,
            }
          : r,
      ),
    );
    setEditingReminder(null);
  };

  const resetChat = () => {
    setMessages([]);
    localStorage.removeItem(MSG_KEY);
    textareaRef.current?.focus();
  };

  const [chatOpen, setChatOpen] = useState(false);

  // Entering Planner Mode always lands on the header, regardless of the previous scroll position.
  useEffect(() => {
    if (!chatOpen) return;
    window.scrollTo(0, 0);
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    return () => window.cancelAnimationFrame(frame);
  }, [chatOpen]);

  const assistantRef = useRef<HTMLElement>(null);
  const focusAssistant = () => {
    assistantRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    textareaRef.current?.focus({ preventScroll: true });
  };
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const taskView = getTaskView(tasks, taskFilter, clock);
  const focusedTask = open.find(t => t.id === focusTaskId);
  const displayedTasks = focusedTask ? [focusedTask] : taskView.visible;
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const todayScreenTime = formatScreenTime(screenTime[getTodayKey()] || 0);

  if (!chatOpen) {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden p-6 text-center">
        <div className="absolute top-6 flex max-w-[calc(100%-3rem)] flex-wrap items-center justify-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm shadow-sm backdrop-blur">
          <Clock className="size-4 text-primary" />
          <span className="font-medium">Active Screen Time Today:</span>
          <UIBadge variant="secondary">{todayScreenTime}</UIBadge>
        </div>

        <Button
          variant="ghost"
          type="button"
          aria-label="Open Planner Mode"
          onClick={() => setChatOpen(true)}
          className="sanctuary-mascot group relative flex size-[min(80vmin,calc(100dvh-10rem))] cursor-pointer items-center justify-center p-0 hover:bg-transparent"
        >
          <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} outfit={outfit} weather={weatherScene} className="h-full w-full" />
          <span className="sanctuary-peek absolute bottom-2 rounded-2xl border border-border bg-card/95 px-5 py-3 text-sm shadow-soft">
            <span className="block font-semibold">{busy ? "Thinking with you" : listening ? "I'm listening" : accountability.meltdown ? "Let's get back on track" : "Ready when you are"}</span>
            <span className="block text-xs text-muted-foreground">{progress.streak > 0 && `${progress.streak}-day streak · `}{open.length} open · {weatherData?.now.condition ?? "Your day, together"} · Open planner</span>
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div className="planner-enter mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 p-4 pb-28 lg:p-6 lg:pb-28">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" className="size-12 shrink-0 p-0" aria-label="Back to Sanctuary" title="Back to Sanctuary" onClick={() => setChatOpen(false)}>
            <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} outfit={outfit} weather={weatherScene} className="size-12" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Planner Mode</h1>
            <p className="text-sm text-muted-foreground">{today}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" className="gap-2" title="See your streak and rewards" onClick={() => rewardsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          <Flame className={`size-4 text-accent ${progress.doneToday ? "fill-accent" : ""}`} /> {progress.streak}-day streak · Level {progress.level}
        </Button>
        <Button variant="outline" className="gap-2" disabled={busy} onClick={() => {
          focusAssistant();
          send("Schedule my open tasks into free slots on my Google Calendar. Propose the slots first and wait for my confirmation before booking.");
        }}>
          <CalendarPlus className="size-4" /> Schedule my tasks
        </Button>
        </div>
      </header>
      {celebration && celebration.unlocked.length === 0 && <CelebrationOverlay celebration={celebration} outfit={outfit} />}
      <UnlockDialog celebration={celebration} onClose={() => setCelebration(null)} onWear={changeOutfit} />
      {/* Badge Offer Modal */}
      <Dialog open={!!offeredBadge} onOpenChange={(openModal) => !openModal && setOfferedBadge(null)}>
        <DialogContent className="sm:max-w-md text-center">
          <DialogHeader className="items-center text-center">
            <div className="mx-auto mb-2 flex size-16 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-500 ring-8 ring-yellow-500/5">
              <Trophy className="size-8" />
            </div>
            <DialogTitle className="text-2xl font-bold">Weekly Badge Offered!</DialogTitle>
            <DialogDescription className="text-muted-foreground text-center">
              Congratulations! You completed all {offeredBadge?.taskCount} to-dos for the week of{" "}
              {offeredBadge ? getWeekRangeLabel(offeredBadge.weekKey) : ""}.
            </DialogDescription>
          </DialogHeader>

          {offeredBadge && (
            <div className="my-3 rounded-xl border bg-card p-4 shadow-sm text-center">
              <div className="text-4xl mb-1">{offeredBadge.icon}</div>
              <h3 className="font-semibold text-lg">{offeredBadge.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{offeredBadge.description}</p>
            </div>
          )}

          <DialogFooter className="sm:justify-center gap-2">
            <Button variant="outline" onClick={() => setOfferedBadge(null)}>
              Later
            </Button>
            <Button onClick={claimBadge} className="bg-yellow-500 text-black hover:bg-yellow-600 font-semibold">
              <Award className="size-4 mr-1.5" /> Claim Badge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Targeted Email Check & Watchlist Dialog */}
      <Dialog open={showEmailFilterDialog} onOpenChange={setShowEmailFilterDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <ShieldAlert className="size-5 text-emerald-600" />
              Targeted Email Search & Watchlist
            </DialogTitle>
            <DialogDescription>
              Specify keywords, subject lines, or sender names to inspect in your inbox.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Search term or phrase
              </label>
              <Input
                placeholder="e.g. Flight, Passport, Amazon, Invoice, Interview"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filterQuery.trim()) {
                    runCustomEmailScan(filterQuery, filterScope, filterDays, filterOnlyUnread);
                  }
                }}
                autoFocus
              />
              <p className="text-[11px] text-muted-foreground">
                Matches the exact word, subject line, or sender name you specify.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Look in
                </label>
                <select
                  value={filterScope}
                  onChange={(e) => setFilterScope(e.target.value as any)}
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
                >
                  <option value="both">Subject or Sender (Broad)</option>
                  <option value="subject">Subject line only</option>
                  <option value="from">Sender name / email only</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Time Range
                </label>
                <select
                  value={filterDays}
                  onChange={(e) => setFilterDays(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                  <option value={0}>All time</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t">
              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filterOnlyUnread}
                  onChange={(e) => setFilterOnlyUnread(e.target.checked)}
                  className="rounded border-border size-3.5 text-primary focus:ring-primary cursor-pointer"
                />
                <span className="font-medium text-foreground">Only look for unread emails</span>
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveToWatchlist}
                  onChange={(e) => setSaveToWatchlist(e.target.checked)}
                  className="rounded border-border size-3.5 text-primary focus:ring-primary cursor-pointer"
                />
                <span className="font-medium text-foreground">Pin to Inbox Sentry Watchlist for 1-click scans</span>
              </label>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="outline" size="sm" onClick={() => setShowEmailFilterDialog(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!filterQuery.trim()}
              onClick={() => runCustomEmailScan(filterQuery, filterScope, filterDays, filterOnlyUnread)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium cursor-pointer"
            >
              <Search className="size-3.5 mr-1.5" />
              Scan Emails
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Badges Collection Dialog */}
      <Dialog open={showBadgesDialog} onOpenChange={setShowBadgesDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Trophy className="size-5 text-yellow-500" /> Earned Badges ({badges.length})
            </DialogTitle>
            <DialogDescription>
              Earn badges by completing all 10+ to-dos listed for a week.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-80 overflow-y-auto space-y-3 py-2">
            {badges.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                <Trophy className="mx-auto size-10 text-muted/50 mb-2" />
                No badges earned yet. Complete 10+ tasks in a week to earn your first badge!
              </div>
            ) : (
              badges.map((b) => (
                <div key={b.id} className="flex items-start gap-3 rounded-lg border p-3 bg-muted/40">
                  <div className="text-3xl shrink-0">{b.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm">{b.title}</h4>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(b.earnedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{b.description}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBadgesDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Completed To-Dos Archive Dialog */}
      <Dialog open={showCompletedDialog} onOpenChange={setShowCompletedDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <CheckCircle2 className="size-5 text-emerald-600" /> Completed To-dos ({done.length})
            </DialogTitle>
            <DialogDescription>
              Completed to-dos are archived and safely stored here. Uncheck any to-do to restore it to your active list, or delete permanently.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-80 overflow-y-auto space-y-2 py-2">
            {done.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                <CheckCircle2 className="mx-auto size-10 text-muted/40 mb-2" />
                No completed to-dos yet. Finish a to-do to see it archived here!
              </div>
            ) : (
              done.map((t) => (
                <div key={t.id} className="flex items-start gap-3 rounded-lg border p-3 bg-muted/30">
                  <Checkbox
                    aria-label={`Restore ${t.title}`}
                    checked={true}
                    className="mt-0.5"
                    onCheckedChange={() =>
                      setTasks((all) =>
                        all.map((x) =>
                          x.id === t.id
                            ? { ...x, done: false, completedAt: null, completedOnTime: null }
                            : x,
                        ),
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium line-through text-muted-foreground">{t.title}</p>
                    {t.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap">{t.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground mt-1">
                      {t.completedAt && (
                        <span>
                          Completed {new Date(t.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                          {t.completedAt.includes("T") && ` at ${new Date(t.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                        </span>
                      )}
                      {t.important && (
                        <UIBadge variant="secondary" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] gap-0.5 font-medium">
                          <Star className="size-2.5 fill-amber-400 text-amber-500" /> Important
                        </UIBadge>
                      )}
                      {t.completedOnTime === true && (
                        <UIBadge variant="secondary" className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 text-[10px]">
                          On time ✓
                        </UIBadge>
                      )}
                      {t.completedOnTime === false && (
                        <UIBadge variant="secondary" className="bg-amber-500/15 text-amber-600 border-amber-500/30 text-[10px]">
                          Late
                        </UIBadge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-primary cursor-pointer"
                      onClick={() => {
                        setShowCompletedDialog(false);
                        openEditTask(t);
                      }}
                      aria-label={`Edit ${t.title}`}
                      title="Edit to-do"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                      onClick={() => setPendingConfirm({ type: "delete", task: t })}
                      aria-label={`Delete ${t.title}`}
                      title="Delete to-do"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between">
            {done.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => {
                  setTasks((all) => all.filter((x) => !x.done));
                }}
              >
                Clear all completed
              </Button>
            ) : <div />}
            <Button variant="outline" onClick={() => setShowCompletedDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tasks Dialog */}
      <Dialog open={showRemindersDialog} onOpenChange={setShowRemindersDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Bell className="size-5 text-primary" /> Tasks
            </DialogTitle>
            <DialogDescription>
              Add tasks with start date and end date to track completion days.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={addDailyReminder} className="space-y-3 rounded-lg border p-3 bg-muted/30">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Task Title</label>
              <Input
                placeholder="e.g. Daily Reading, Exercise, Study Routine"
                value={newReminderTitle}
                onChange={(e) => setNewReminderTitle(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Start Date</label>
                <Input
                  type="date"
                  value={newReminderStartDate}
                  onChange={(e) => setNewReminderStartDate(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">End Date</label>
                <Input
                  type="date"
                  value={newReminderEndDate}
                  onChange={(e) => setNewReminderEndDate(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
            </div>
            <Button type="submit" size="sm" disabled={!newReminderTitle.trim()} className="w-full h-8 text-xs font-semibold gap-1">
              <Plus className="size-3.5" /> Add Task
            </Button>
          </form>

          <div className="max-h-60 overflow-y-auto space-y-2 py-1">
            {reminders.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No tasks configured yet. Add one above!
              </p>
            ) : (
              reminders.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-md border p-2.5 bg-card">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Checkbox
                      checked={r.enabled}
                      onCheckedChange={() => toggleReminderEnabled(r.id)}
                      aria-label={`Toggle ${r.title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className={`text-sm font-medium leading-tight ${!r.enabled ? "line-through text-muted-foreground" : ""}`}>
                          {r.title}
                        </p>
                        <UIBadge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold">
                          {formatReminderDaysRecord(r.completedCount)}
                        </UIBadge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatReminderRange(r.startDate, r.endDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-primary cursor-pointer"
                      onClick={() => openEditReminder(r)}
                      aria-label={`Edit ${r.title}`}
                      title="Edit task title and dates"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                      onClick={() => deleteReminder(r.id)}
                      aria-label={`Delete ${r.title}`}
                      title="Delete task"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemindersDialog(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task Action Confirmation Dialog */}
      <Dialog open={!!pendingConfirm} onOpenChange={(openModal) => !openModal && setPendingConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingConfirm?.type === "delete"
                ? "Confirm Task Deletion"
                : pendingConfirm?.type === "move"
                ? "Confirm Move to Tomorrow"
                : "Confirm Move All Open to Tomorrow"}
            </DialogTitle>
            <DialogDescription>
              {pendingConfirm?.type === "delete"
                ? `Are you sure you want to delete "${pendingConfirm.task?.title}"? This cannot be undone.`
                : pendingConfirm?.type === "move"
                ? `Are you sure you want to reschedule "${pendingConfirm.task?.title}" to tomorrow (${getTomorrowDateStr()})?`
                : `Are you sure you want to move all open to-dos to tomorrow (${getTomorrowDateStr()})?`}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => setPendingConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant={pendingConfirm?.type === "delete" ? "destructive" : "default"}
              onClick={() => {
                if (!pendingConfirm) return;
                const tomorrowStr = getTomorrowDateStr();

                if (pendingConfirm.type === "delete" && pendingConfirm.task) {
                  const targetId = pendingConfirm.task.id;
                  setTasks((all) => all.filter((x) => x.id !== targetId));
                } else if (pendingConfirm.type === "move" && pendingConfirm.task) {
                  const targetId = pendingConfirm.task.id;
                  setTasks((all) =>
                    all.map((x) => (x.id === targetId ? { ...x, due: tomorrowStr, moved: true } : x))
                  );
                } else if (pendingConfirm.type === "batch_move") {
                  setTasks((all) =>
                    all.map((x) => (!x.done ? { ...x, due: tomorrowStr, moved: true } : x))
                  );
                }
                setPendingConfirm(null);
              }}
            >
              {pendingConfirm?.type === "delete"
                ? "Delete Task"
                : pendingConfirm?.type === "move"
                ? "Move to Tomorrow"
                : "Move All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit To-Do Task Dialog */}
      <Dialog open={!!editingTask} onOpenChange={(openModal) => !openModal && setEditingTask(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Pencil className="size-5 text-primary" /> Edit To-Do
            </DialogTitle>
            <DialogDescription>
              Update the title, description, deadline date, and time for this to-do.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveEditedTask} className="space-y-3 py-2">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Title</label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="To-do title"
                className="h-9 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Description (optional)</label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Add optional notes or instructions"
                className="text-sm min-h-[70px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Deadline Date</label>
                <Input
                  type="date"
                  value={editDue}
                  onChange={(e) => setEditDue(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Deadline Time</label>
                <Input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 pb-1">
              <span className="text-xs font-semibold text-muted-foreground">Priority / Importance</span>
              <Button
                type="button"
                variant={editImportant ? "secondary" : "outline"}
                size="sm"
                onClick={() => setEditImportant((prev) => !prev)}
                className={`h-8 px-3 text-xs font-medium cursor-pointer transition-colors gap-1.5 ${
                  editImportant
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 font-semibold hover:bg-amber-500/25"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Star className={`size-3.5 ${editImportant ? "fill-amber-400 text-amber-500" : ""}`} />
                <span>{editImportant ? "Marked as Important" : "Mark as Important"}</span>
              </Button>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingTask(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!editTitle.trim()}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Task Routine Dialog */}
      <Dialog open={!!editingReminder} onOpenChange={(openModal) => !openModal && setEditingReminder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Pencil className="size-5 text-primary" /> Edit Task
            </DialogTitle>
            <DialogDescription>
              Update the title, start date, and end date for this daily task routine.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveEditedReminder} className="space-y-3 py-2">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Task Title</label>
              <Input
                value={editRemTitle}
                onChange={(e) => setEditRemTitle(e.target.value)}
                placeholder="Task title"
                className="h-9 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Start Date</label>
                <Input
                  type="date"
                  value={editRemStartDate}
                  onChange={(e) => setEditRemStartDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">End Date</label>
                <Input
                  type="date"
                  value={editRemEndDate}
                  onChange={(e) => setEditRemEndDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingReminder(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!editRemTitle.trim()}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <aside aria-label="Planner" className="flex min-w-0 flex-col gap-6">
        <div className="min-w-0">
        {/* Weather Card Widget with Live Real-Time Weather */}
        {(() => {
          const IconComp = getWeatherIcon(weatherData?.now.condition);
          const temp = weatherData ? `${Math.round(weatherData.now.tempC)}°C` : "7°C";
          const conditionStr = weatherData?.now.condition || "Clear";
          const locStr = weatherData?.location ? `Weather ${weatherData.location}` : "Weather Berlin";

          return (
            <div className="border-b p-4 bg-amber-500/5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <span>{locStr}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer ml-1"
                    onClick={() => fetchLiveWeather()}
                    title="Refresh live weather"
                  >
                    <RotateCcw className="size-3" />
                  </Button>
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-extrabold tracking-tight">{temp}</span>
                  <span className="text-xs text-muted-foreground font-medium">{conditionStr}</span>
                </div>
                {weatherData && (
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    Feels like {Math.round(weatherData.now.feelsLikeC)}°C · Wind {weatherData.now.windKmh} km/h
                  </div>
                )}
                {outfit?.tip && <div className="text-xs font-medium mt-1">👕 {outfit.tip}</div>}
                {outfit && <OutfitPicker available={availableOutfits} unlocked={unlockedCostumes} active={outfit.costume} preference={outfitPreference} onChange={changeOutfit} />}
              </div>
              <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
                <IconComp className="size-8 text-amber-500 animate-pulse" />
                <span className="text-[10px] font-bold mt-1 text-center max-w-[70px] truncate">{conditionStr}</span>
              </div>
            </div>
          );
        })()}

        {/* Priority Inbox Sentry & Watchlist Widget */}
        <div className="border-b p-4 bg-emerald-500/5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <ShieldAlert className="size-4 text-emerald-600" />
              <span>Inbox Sentry</span>
              <UIBadge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold">
                Live Watch
              </UIBadge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowEmailFilterDialog(true)}
              className="h-6 px-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 cursor-pointer"
              title="Configure custom email search specifications"
            >
              <Filter className="size-3 mr-1" />
              Custom
            </Button>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-muted-foreground font-medium">Watching:</span>
              {customWatches.length === 0 && <span className="text-muted-foreground">No saved filters yet</span>}
              {customWatches.map((w) => (
                <span key={w.id} onClick={() => runCustomEmailScan(w.term, w.scope, w.days, false, w.name)} className="group inline-flex items-center gap-1 bg-secondary/80 hover:bg-secondary text-foreground border border-border px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer" title={`Scan for "${w.term}"`}>
                  <Search className="size-2.5 text-muted-foreground" /><span>{w.name}</span>
                  <button type="button" onClick={(e) => removeCustomWatch(w.id, e)} className="opacity-50 hover:opacity-100 hover:text-destructive transition-opacity ml-0.5" title="Remove from watchlist"><X className="size-2.5" /></button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1 [&>*]:flex-1">
              <Button variant="outline" size="sm" className="h-7 text-[11px] font-medium border-border text-foreground hover:bg-accent cursor-pointer" onClick={() => setShowEmailFilterDialog(true)} title="Targeted scan"><Filter className="size-3 mr-1 text-muted-foreground" />Search...</Button>
            </div>
            <Button variant="outline" size="sm" className="mt-1.5 h-8 w-full text-[11px] font-medium cursor-pointer" onClick={runLatestEmailScan} title="Parse full email contents"><Mail className="size-3 mr-1" />Parse latest emails</Button>
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-emerald-500/15 bg-background/50 p-1.5">
              {(["latest", "subject", "from", "keywords"] as const).map((mode) => (
                <button key={mode} type="button" onClick={() => setParseMode(mode)} className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${parseMode === mode ? "bg-emerald-600 text-white" : "text-muted-foreground hover:bg-emerald-500/10"}`}>
                  {mode === "latest" ? "Latest" : mode === "subject" ? "By Subject" : mode === "from" ? "By Sender" : "By Keywords"}
                </button>
              ))}
            </div>
            {parseMode !== "latest" && (
              <div className="flex gap-1.5">
                <Input value={parseInput} onChange={(e) => setParseInput(e.target.value)} placeholder={parseMode === "subject" ? "Invoice, Meeting, Tickets" : parseMode === "from" ? "billing@stripe.com" : "contract, urgent"} className="h-8 text-xs" />
                <Button type="button" size="icon" variant="outline" className="size-8 shrink-0" aria-label="Pin filter" title="Pin filter" onClick={() => { if (parseInput.trim()) runCustomEmailScan(parseInput, parseMode, 0, false, undefined, true); }}><Plus className="size-3.5" /></Button>
                <Button type="button" size="sm" className="h-8 text-xs" disabled={!parseInput.trim()} onClick={() => runCustomEmailScan(parseInput, parseMode, 0, false, undefined, false)}>Parse</Button>
              </div>
            )}
          </div>
        </div>

        {/* Articulation Practice & Merriam-Webster Word Card Widget (Above To-Dos) */}
        <div className="border-b p-4 bg-primary/5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen className="size-4 text-primary" />
              Articulation Practice
            </div>
            <div className="flex items-center gap-1">
              {(wordLog.length > 0 || practiceLog.length > 0) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px] font-medium hover:text-primary cursor-pointer"
                  onClick={downloadWordLog}
                  title="Download your word journal as a Word document"
                >
                  <Download className="size-3.5 mr-1" />
                  Journal ({practiceLog.length} {practiceLog.length === 1 ? "speech" : "speeches"})
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-[11px] font-medium hover:text-primary cursor-pointer"
                onClick={fetchWordDirectly}
              >
                Fetch Word
              </Button>
            </div>
          </div>

          {currentWord ? (
            <div className="rounded-lg border bg-card p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1"><span className="font-bold text-base text-primary">{currentWord}</span><CopyWordButton word={currentWord} /></span>
                <UIBadge variant="secondary" className="text-[10px] bg-primary/10 text-primary border-primary/20">Merriam-Webster</UIBadge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => start1MinResearch(currentWord)}
                  className="h-8 flex-1 text-xs font-semibold cursor-pointer"
                >
                  <Clock className="size-3.5 mr-1" />
                  {researchTimer !== null ? `${researchTimer}s Research` : "Start 1-Min Research"}
                </Button>
                <Button
                  size="sm"
                  variant={recording ? "destructive" : "outline"}
                  onClick={recording ? stopRecording : startRecording}
                  className="h-8 flex-1 text-xs font-semibold cursor-pointer"
                >
                  {recording ? <MicOff className="size-3.5 mr-1" /> : <Mic className="size-3.5 mr-1" />}
                  {recording ? `Stop & Save (${formatDuration(recordSeconds)})` : "Record My Speech"}
                </Button>
              </div>
              {recording && (
                <p role="status" aria-live="polite" className="mt-2 max-h-28 overflow-y-auto rounded-md border bg-background p-2 text-xs">
                  {recordText || "Listening… start speaking."}
                </p>
              )}
              {!recording && lastPractice && (
                <div className="mt-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2 text-xs">
                  <p className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    Saved to your journal{practiceInDoc ? " and Google Doc" : ""} · {lastPractice.date} {lastPractice.time}
                  </p>
                  <a
                    href="https://docs.google.com/document/d/1-0JH56TYrjDCZ14FNOGBV_Ubl-c05F9ZleLMb_BmHnI/edit"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-medium text-primary underline"
                  >
                    Open journal in Google Docs
                  </a>
                  <p className="mt-1 max-h-28 overflow-y-auto break-words">{lastPractice.speech}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    className="mt-1 h-7 px-2 text-[11px] font-medium hover:text-primary cursor-pointer"
                    onClick={() =>
                      send(
                        `Here is my articulation practice speech on the word "${lastPractice.word}". Give me brief feedback on clarity, word usage and structure:\n\n${lastPractice.speech}`,
                      )
                    }
                  >
                    Get AIVA's feedback
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-3 text-center bg-background/50">
              <Button
                size="sm"
                variant="outline"
                className="h-9 w-full text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                onClick={fetchWordDirectly}
              >
                <BookOpen className="size-3.5 mr-1.5 text-primary" />
                Get Merriam-Webster Word
              </Button>
            </div>
          )}
        </div>

        </div>
        <div className="grid min-w-0 items-start gap-6 md:grid-cols-2">
      <main ref={assistantRef} aria-label="Chat with AIVA" className="flex h-[48rem] min-h-0 min-w-0 scroll-mt-4 flex-col overflow-hidden border bg-background md:sticky md:top-4">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="size-14 p-0" type="button" aria-label="Focus chat" title="Focus chat" onClick={focusAssistant}>
              <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} outfit={outfit} weather={weatherScene} className="size-14" />
            </Button>
            <div>
              <h2 className="text-xl font-semibold leading-tight">AIVA Chat</h2>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {moodLabel} · {today}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {speaking && (
              <Button
                variant="destructive"
                size="sm"
                onClick={stopVoice}
                className="h-8 gap-1.5 animate-pulse text-xs font-semibold"
                aria-label="Stop agent voice"
              >
                <VolumeX className="size-3.5" /> Stop Voice
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={toggleMute} aria-label={muted ? "Turn voice on" : "Mute voice"} title={muted ? "Unmute agent voice" : "Mute agent voice"}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Profile & Reminders menu" title="Profile & Reminders">
                  <User className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Profile & Settings</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setShowRemindersDialog(true)} className="cursor-pointer">
                  <Bell className="size-4 mr-2 text-primary" /> Tasks ({reminders.filter((r) => r.enabled).length})
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowCompletedDialog(true)} className="cursor-pointer">
                  <CheckCircle2 className="size-4 mr-2 text-emerald-600" /> Completed To-dos ({done.length})
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowBadgesDialog(true)} className="cursor-pointer">
                  <Trophy className="size-4 mr-2 text-yellow-500" /> Earned Badges ({badges.length})
                </DropdownMenuItem>
                {messages.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={resetChat} className="cursor-pointer text-destructive focus:text-destructive">
                      <RotateCcw className="size-4 mr-2" /> Clear history
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {accountability.meltdown && (
          <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-3 border-b border-destructive/30 bg-destructive/10 px-5 py-3">
            <TriangleAlert className="size-5 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-destructive">{accountability.overdue.length} overdue task(s) past deadline · AIVA is stressed</p>
              <p className="break-words">{accountability.overdue[0]?.title} — finished, or still pending?</p>
            </div>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => send("Check in on my overdue tasks past their deadline. Ask whether I've finished each task, one at a time. If not, ask for a realistic next step or new due date.")}>Check in</Button>
          </div>
        )}

        {researchTimer !== null && (
          <div role="status" aria-live="polite" className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/30 bg-primary/10 px-5 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="size-4 text-primary animate-pulse" />
              <span className="font-semibold text-primary">1-Minute Word Research:</span>
              <span className="font-mono text-lg font-extrabold text-primary">{researchTimer}s</span>
              {currentWord && <UIBadge variant="secondary" className="font-semibold bg-background">{currentWord}</UIBadge>}
            </div>
            <div className="flex items-center gap-2">
              {researchTimer > 0 ? (
                <Button size="sm" onClick={() => { setResearchTimer(0); setResearchActive(false); startRecording(); }} className="h-8 text-xs font-semibold">
                  Ready to Speak Now
                </Button>
              ) : recording ? (
                <Button size="sm" variant="destructive" onClick={stopRecording} className="h-8 text-xs font-semibold">
                  <MicOff className="size-3.5 mr-1" />
                  Stop & Save ({formatDuration(recordSeconds)})
                </Button>
              ) : (
                <Button size="sm" onClick={startRecording} className="h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Mic className="size-3.5 mr-1" />
                  Time's Up! Record Your Speech
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => { setResearchTimer(null); setResearchActive(false); }} className="h-8 text-xs">
                Dismiss
              </Button>
            </div>
          </div>
        )}

        <Conversation className="min-h-0 flex-1">
          <ConversationContent className="mx-auto w-full max-w-3xl">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center gap-6 py-10 text-center">
                <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} outfit={outfit} weather={weatherScene} className="size-36" />
                <div>
                  <h2 className="text-3xl font-semibold">Good to see you.</h2>
                  <p className="mt-2 text-muted-foreground">
                    Talk or type. I can handle your email and calendar, brief you on weather and news, and track your to-dos.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK.map((q) => (
                    <Button key={q.label} variant="outline" className="rounded-full" onClick={() => send(q.prompt)}>
                      <q.icon className="size-4 text-primary" /> {q.label}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent>
                    {m.parts.map((part, i) => {
                      if (part.type === "text") {
                        return m.role === "user" ? (
                          <p key={i} className="whitespace-pre-wrap">{part.text}</p>
                        ) : (
                          <div key={i} className="space-y-1">
                            <AivaActionContext.Provider value={{ tasks, busy, error: errorText, request: (text) => { if (!busy) send(text); } }}>
                              <MessageResponse>{part.text}</MessageResponse>
                            </AivaActionContext.Provider>
                            <div className="flex items-center gap-1.5 pt-0.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[11px] text-muted-foreground hover:text-primary hover:bg-primary/10 gap-1 rounded-full cursor-pointer"
                                onClick={() => speakText(part.text)}
                                title="Click to listen to this response"
                              >
                                <Volume2 className="size-3" /> Listen
                              </Button>
                            </div>
                          </div>
                        );
                      }
                      if (part.type.startsWith("tool-")) {
                        const p = part as ToolPart & { type: `tool-${string}` };
                        const meta = TOOL_META[part.type.slice(5)];
                        return (
                          <Tool key={i} defaultOpen={false}>
                            <ToolHeader
                              type={p.type as never}
                              state={p.state}
                              title={meta?.label ?? part.type.slice(5)}
                            />
                            <ToolContent>
                              <ToolInput input={p.input} />
                              <ToolOutput output={p.output} errorText={p.errorText} />
                            </ToolContent>
                          </Tool>
                        );
                      }
                      return null;
                    })}
                  </MessageContent>
                </Message>
              ))
            )}
            {status === "submitted" && (
              <Message from="assistant">
                <MessageContent>
                  <Shimmer>Thinking…</Shimmer>
                </MessageContent>
              </Message>
            )}
            {errorText && (
              <p className="rounded-lg border border-destructive/40 px-4 py-3 text-sm text-destructive">{errorText}</p>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <div className="border-t p-4">
          <div className="mx-auto max-w-3xl">
            {messages.length > 0 && (
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                {QUICK.map((q) => (
                  <Button
                    key={q.label}
                    variant="secondary"
                    size="sm"
                    className="shrink-0 rounded-full"
                    disabled={busy}
                    onClick={() => send(q.prompt)}
                  >
                    <q.icon className="size-3.5" /> {q.label}
                  </Button>
                ))}
              </div>
            )}
            <PromptInput onSubmit={({ text }) => send(text)}>
              <PromptInputTextarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AIVA anything — or tap the mic"
              />
              <PromptInputFooter className="justify-end gap-2">
                <Button
                  type="button"
                  variant={listening ? "default" : "ghost"}
                  size="icon"
                  onClick={toggleMic}
                  aria-label={listening ? "Stop listening" : "Speak to AIVA"}
                >
                  {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                </Button>
                <PromptInputSubmit status={status} onStop={stop} disabled={!busy && !input.trim()} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      </main>
        <div className="min-w-0 space-y-6">
        {/* Highlighted Tasks Card Widget */}
        <div className="min-h-96 min-w-0 rounded-3xl border border-border bg-linear-to-br from-secondary/60 to-card p-5 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <Bell className="size-4 text-primary animate-pulse" />
              Tasks
              <UIBadge variant="secondary" className="bg-primary/20 text-primary border-primary/30 text-[10px] font-bold">
                {reminders.filter((r) => r.enabled).length} Active
              </UIBadge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
              onClick={() => setShowRemindersDialog(true)}
            >
              Manage / Add
            </Button>
          </div>

          {reminders.filter((r) => r.enabled).length === 0 ? (
            <div className="rounded-lg border border-dashed border-primary/30 p-3 text-center bg-background/60">
              <p className="text-xs text-muted-foreground mb-2">
                No tasks active. Set up tasks to track your daily progress!
              </p>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                onClick={() => setShowRemindersDialog(true)}
              >
                <Plus className="size-3.5 mr-1" /> Add Task
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {reminders
                .filter((r) => r.enabled)
                .map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border bg-card p-2.5 shadow-xs hover:border-primary/40 transition-colors">
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-xs leading-tight">{r.title}</span>
                        <UIBadge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold">
                          {formatReminderDaysRecord(r.completedCount)}
                        </UIBadge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {formatReminderRange(r.startDate, r.endDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-primary cursor-pointer"
                        onClick={() => openEditReminder(r)}
                        aria-label={`Edit ${r.title}`}
                        title="Edit task title and dates"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs font-semibold shrink-0 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border-primary/30 cursor-pointer"
                        onClick={() => completeDailyReminder(r.id)}
                        title="Mark completed for today"
                      >
                        <CheckSquare className="size-3.5 mr-1" /> Done
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        <section aria-label="To-dos" className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="border-b px-4 py-3.5 flex flex-wrap gap-3 items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              To-dos
              {weeklyStats.isComplete && (
                <UIBadge variant="secondary" className="bg-yellow-500/15 text-yellow-600 border-yellow-500/30 text-[10px]">
                  Week Complete 🏆
                </UIBadge>
              )}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{open.length} open</span>
              {done.length > 0 && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setShowCompletedDialog(true)}
                    className="text-emerald-600 hover:underline font-medium cursor-pointer"
                    title="View completed to-dos archive"
                  >
                    {done.length} completed
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {done.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCompletedDialog(true)}
                className="h-8 gap-1 px-2.5 text-xs font-medium text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
                title="View completed to-dos archive"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{done.length}</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsTaskFormExpanded((prev) => !prev)}
              className="h-8 gap-1.5 px-2.5 text-xs font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer"
              title={isTaskFormExpanded ? "Collapse task form" : "Add new to-do"}
            >
              <Plus className={`size-3.5 transition-transform duration-200 ${isTaskFormExpanded ? "rotate-45" : ""}`} />
              <span>{isTaskFormExpanded ? "Close" : "Add"}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBadgesDialog(true)}
              className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
              title="View earned badges"
            >
              <Trophy className="size-3.5 text-yellow-500" />
              {badges.length} Badges
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-b px-4 py-2 text-xs">
          {cloud.user ? (
            <>
              <span className="truncate text-muted-foreground">
                {cloud.status === "syncing" ? "Syncing…" : cloud.status === "error" ? "Sync problem — retrying on next change" : "Synced across your devices"}
                {" · "}
                {cloud.user.email}
              </span>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={cloud.signOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <span className="text-muted-foreground">Sign in to sync to-dos on all devices</span>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={cloud.signIn}>
                Sign in with Google
              </Button>
            </>
          )}
        </div>

        <div ref={rewardsRef} className="scroll-mt-4">
          <RewardsCard progress={progress} todayDone={taskView.todayDone} todayTotal={taskView.todayTotal} sound={celebrationSound} onSoundChange={changeCelebrationSound}
            wardrobeButton={<OutfitPicker available={availableOutfits} unlocked={unlockedCostumes} active={outfit?.costume} preference={outfitPreference} onChange={changeOutfit} label={`Rewards ${progress.unlocked.length}/${REWARDS.length}`} className="" />} />
        </div>
        <div className="border-b px-4 py-3 bg-muted/30">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium">This Week ({weeklyStats.total} / {MIN_WEEKLY_TASKS})</span>
            <span className="text-muted-foreground">{weeklyStats.completed}/{weeklyStats.total} done</span>
          </div>
          <Progress
            value={weeklyStats.total > 0 ? (weeklyStats.completed / weeklyStats.total) * 100 : 0}
            className="h-1.5 mb-1.5"
          />

          {!weeklyStats.hasMinimum10 && (
            <div className="mt-1">
              <span className="text-[11px] text-muted-foreground">Minimum 10 tasks required for weekly badge</span>
            </div>
          )}
        </div>

        {isTaskFormExpanded && (
          <form
            onSubmit={(e) => {
              addManualTask(e);
              setIsTaskFormExpanded(false);
            }}
            className="flex flex-col gap-2 px-4 pt-3 border-b pb-3 bg-card animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="flex gap-2">
              <Input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a task title…"
                className="h-9 text-sm"
                autoFocus
              />
              <Button
                type="button"
                variant={newTaskImportant ? "secondary" : "outline"}
                size="icon"
                className={`h-9 w-9 shrink-0 cursor-pointer transition-colors ${
                  newTaskImportant
                    ? "bg-amber-500/20 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/30"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setNewTaskImportant((prev) => !prev)}
                title={newTaskImportant ? "Marked as Important (Click to unmark)" : "Mark as Important"}
                aria-label="Toggle important status"
              >
                <Star className={`size-4 ${newTaskImportant ? "fill-amber-400 text-amber-500" : ""}`} />
              </Button>
              <Button type="submit" size="icon" className="h-9 w-9 shrink-0 cursor-pointer" aria-label="Add task" disabled={!newTask.trim()}>
                <Plus className="size-4" />
              </Button>
            </div>
            <Input
              value={newTaskDesc}
              onChange={(e) => setNewTaskDesc(e.target.value)}
              placeholder="Add description (optional)…"
              className="h-7 text-xs"
            />
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                className="h-7 text-xs flex-1"
                title="Due date (optional)"
              />
              <Input
                type="time"
                value={newTaskTime}
                onChange={(e) => setNewTaskTime(e.target.value)}
                className="h-7 text-xs flex-1"
                title="Time (optional)"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setNewTaskImportant((prev) => !prev)}
                className={`h-7 px-2 text-xs font-medium cursor-pointer transition-colors gap-1 ${
                  newTaskImportant
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold hover:bg-amber-500/25"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Toggle priority: Mark this task as important"
              >
                <Star className={`size-3 ${newTaskImportant ? "fill-amber-400 text-amber-500" : ""}`} />
                <span>{newTaskImportant ? "Important ★" : "Important?"}</span>
              </Button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap gap-2 px-4 pt-4" aria-label="Filter to-dos">
          {TASK_FILTERS.map(filter => <Button key={filter} size="sm" variant={taskFilter === filter ? "default" : "outline"} aria-pressed={taskFilter === filter} className="rounded-full text-xs" onClick={() => { setFocusTaskId(null); void navigate({ search: prev => ({ ...prev, taskFilter: filter === "All" ? undefined : filter }), replace: true, resetScroll: false }); }}>{filter} <span className="opacity-70">{taskView.counts[filter]}</span></Button>)}
        </div>
        {focusedTask && <div role="status" className="mx-4 mt-4 flex items-center justify-between gap-2 rounded-xl bg-primary/10 p-3 text-sm"><span>Focus mode · just this next step</span><Button variant="ghost" size="sm" onClick={() => setFocusTaskId(null)}>Show all tasks</Button></div>}
        <p role="status" aria-live="polite" className="px-4 pt-2 text-xs text-primary">{taskFeedback}</p>
        <ul className="flex-1 space-y-3 overflow-y-auto p-4">
          {displayedTasks.length === 0 && open.length > 0 && <li className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No to-dos in this view. <Button variant="link" size="sm" onClick={() => void navigate({ search: prev => ({ ...prev, taskFilter: undefined }), resetScroll: false })}>Show all</Button></li>}
          {open.length === 0 && (
            <li className="py-8 text-center text-sm text-muted-foreground">
              {done.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground text-base">All caught up! 🎉</p>
                  <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                    You've completed all your to-dos. They are archived and safely stored.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 mt-2 cursor-pointer text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10"
                    onClick={() => setShowCompletedDialog(true)}
                  >
                    <CheckCircle2 className="size-3.5 mr-1" />
                    View {done.length} completed
                  </Button>
                </div>
              ) : (
                "Nothing yet. Add one here or ask AIVA."
              )}
            </li>
          )}
          {displayedTasks.map((t, index) => {
            const timeRemaining = formatTimeRemaining(t.due, t.time, clock);
            const canMove = !t.moved && (!t.due || t.due < getTomorrowDateStr());

            return (
              <Fragment key={t.id}>
              {(!displayedTasks[index - 1] || taskView.group(displayedTasks[index - 1]!) !== taskView.group(t)) && <li className="list-none flex items-center gap-2 pt-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"><span className={`size-1.5 rounded-full ${taskView.group(t) === "Overdue" ? "bg-destructive" : "bg-primary"}`} />{taskView.group(t)}{!t.due && " · at your pace"}</li>}
              <li className={`task-tactile-card group grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-border bg-background/50 p-4 ${t.important ? "task-important" : ""}`}>

                <Checkbox
                  aria-label={`Mark ${t.title} done`}
                  checked={false}
                  className="size-6 rounded-full border-2 border-primary/50 transition-transform hover:scale-110 hover:bg-primary/15"
                  onCheckedChange={(v) => {
                    setTaskFeedback(`Nice work — ${t.title} completed.`);
                    setTasks((all) =>
                      all.map((x) => {
                        if (x.id !== t.id) return x;
                        const isDone = v === true;
                        const nowDate = new Date();
                        const todayStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;
                        const timeStr = `${String(nowDate.getHours()).padStart(2, "0")}:${String(nowDate.getMinutes()).padStart(2, "0")}`;

                        let completedAt = x.completedAt;
                        let completedOnTime = x.completedOnTime;

                        if (isDone && !x.done) {
                          completedAt = nowDate.toISOString();
                          const isLate = x.due && (x.due < todayStr || (x.due === todayStr && x.time && x.time < timeStr));
                          completedOnTime = !isLate;
                        }

                        const updated = { ...x, done: isDone, completedAt, completedOnTime };
                        if (isDone) {
                          logTaskToGoogleDocs(updated).catch(console.error);
                        }
                        return updated;
                      }),
                    );
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-medium">{t.title}</p>
                    {!wins.some(w => w.id === t.id) && <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[11px] font-semibold">+{getTaskXp(t, !accountability.overdue.some(o => o.id === t.id))} XP</span>}
                    {t.important && (
                      <UIBadge
                        variant="secondary"
                        className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] px-1.5 py-0 h-4 gap-0.5 font-semibold shrink-0"
                      >
                        <Star className="size-2.5 fill-amber-400 text-amber-500" />
                        Important
                      </UIBadge>
                    )}
                  </div>
                  {t.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap">{t.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground mt-0.5">
                    {t.due && timeRemaining && (
                      <span className={accountability.overdue.some((task) => task.id === t.id) ? "font-semibold text-destructive flex items-center gap-1" : "flex items-center gap-1 text-muted-foreground"}>
                        <Clock className="size-3 shrink-0 text-muted-foreground" />
                        {timeRemaining}
                      </span>
                    )}
                  </div>
                </div>
                <div className="col-start-2 flex flex-wrap items-center gap-1 border-t border-border/60 pt-2">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" aria-label={`Focus on ${t.title}`} onClick={() => setFocusTaskId(t.id)}>Focus</Button>
                  <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={busy} aria-label={`Schedule ${t.title}`} onClick={() => { focusAssistant(); send(`Propose a Google Calendar slot for task id ${JSON.stringify(t.id)} (${t.title}). Ask for my confirmation before booking.`); }}><CalendarDays className="size-3.5" />Schedule</Button>
                  <button
                    type="button"
                    aria-label={t.important ? "Unmark important" : "Mark as important"}
                    title={t.important ? "Unmark important" : "Mark as important"}
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      t.important
                        ? "text-amber-500 opacity-100 hover:text-amber-600"
                        : "text-muted-foreground hover:text-amber-500"
                    }`}
                    onClick={(e) => toggleTaskImportant(t.id, e)}
                  >
                    <Star className={`size-4 ${t.important ? "fill-amber-400" : ""}`} />
                  </button>
                  <button
                    type="button"
                    aria-label="Edit task"
                    title="Edit task title, description, deadline"
                    className="text-muted-foreground hover:text-primary p-1 rounded transition-colors cursor-pointer"
                    onClick={() => openEditTask(t)}
                  >
                    <Pencil className="size-4" />
                  </button>
                  {canMove && (
                    <button
                      type="button"
                      aria-label="Move task to tomorrow"
                      title="Move task to tomorrow"
                      className="text-muted-foreground hover:text-primary p-1 rounded transition-colors cursor-pointer"
                      onClick={() => setPendingConfirm({ type: "move", task: t })}
                    >
                      <CalendarPlus className="size-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete task"
                    title="Delete task"
                    className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors cursor-pointer"
                    onClick={() => setPendingConfirm({ type: "delete", task: t })}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
              </Fragment>
            );
          })}
          {open.length > 0 && done.length > 0 && (
            <li className="pt-3 pb-1 border-t mt-3 list-none">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCompletedDialog(true)}
                className="w-full justify-center text-xs text-muted-foreground hover:text-foreground h-7 gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                <span>View {done.length} completed to-do{done.length === 1 ? "" : "s"}</span>
              </Button>
            </li>
          )}
        </ul>
        </section>
        </div>
        </div>
      </aside>
      <Button variant="ghost" className="fixed bottom-5 right-5 z-30 size-20 p-0 hover:bg-transparent" aria-label="Talk to AIVA" title="Talk to AIVA" onClick={() => focusAssistant()}>
        <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} outfit={outfit} weather={weatherScene} className="size-20" />
      </Button>
    </div>
  );
}
