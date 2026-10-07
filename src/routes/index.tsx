import { useChat } from "@ai-sdk/react";
import { createFileRoute } from "@tanstack/react-router";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckSquare,
  ListTodo,
  Mail,
  Mic,
  MicOff,
  Newspaper,
  Plus,
  Send,
  Sun,
  Volume2,
  VolumeX,
  Sunrise,
  CopyX,
  Ticket,
  RotateCcw,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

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
import { AivaMascot } from "@/components/aiva-mascot";
import { getTaskAccountability, TASK_TOOL_NAMES, type Task } from "@/lib/assistant/tasks";

export const Route = createFileRoute("/")({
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

type Recog = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const QUICK = [
  { icon: Sunrise, label: "Today's briefing", prompt: "Give me my daily briefing." },
  { icon: Sun, label: "Weather", prompt: "What's the weather like?" },
  { icon: Newspaper, label: "Top news", prompt: "What are the top news headlines?" },
  { icon: Mail, label: "Unread emails", prompt: "Summarize my unread emails." },
  { icon: Ticket, label: "Book accepted events", prompt: "Scan my emails for events I've accepted and propose calendar slots for any that are missing." },
  { icon: CheckSquare, label: "Check my to-dos", prompt: "Check in with me on my open to-dos — ask me which ones I've done." },
  { icon: CopyX, label: "Clean double bookings", prompt: "Check my calendar for double bookings over the next two weeks." },
    { icon: CalendarDays, label: "My next 7 days", prompt: "Give me my schedule for the next 7 days." },
  { icon: BookOpen, label: "Word of the day", prompt: "Give me today's word of the day." },
  {
    icon: CalendarPlus,
    label: "Find a free slot",
    prompt: "Find me a free 30-minute slot tomorrow and help me book it.",
  },
  { icon: ListTodo, label: "What's on my list?", prompt: "What's on my to-do list?" },
];

const TOOL_META: Record<string, { label: string; icon: typeof Mail }> = {
  search_emails: { label: "Reading your email", icon: Mail },
  list_calendar_events: { label: "Checking your calendar", icon: CalendarDays },
  book_calendar_slot: { label: "Booking a calendar slot", icon: CalendarPlus },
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

function Index() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [input, setInput] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);
  const tasksRef = useRef<Task[]>([]);
  const appliedRef = useRef<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  tasksRef.current = tasks;
  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const recogRef = useRef<Recog | null>(null);
  const spokenRef = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { messages, sendMessage, status, stop, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages: msgs }) => ({
        body: {
          messages: msgs,
          tasks: tasksRef.current,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          now: new Date().toISOString(),
        },
      }),
    }),
    onError: (e) => setErrorText(e.message || "Something went wrong."),
  });

  // Load saved state after mount
  useEffect(() => {
    try {
      const m = localStorage.getItem(MSG_KEY);
      if (m) setMessages(JSON.parse(m) as UIMessage[]);
      const t = localStorage.getItem(TASK_KEY);
      if (t) setTasks(JSON.parse(t) as Task[]);
      const a = localStorage.getItem(APPLIED_KEY);
      if (a) appliedRef.current = new Set(JSON.parse(a) as string[]);
      setMuted(localStorage.getItem(MUTE_KEY) === "1");
      if (m) for (const x of JSON.parse(m) as UIMessage[]) spokenRef.current.add(x.id);
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
    textareaRef.current?.focus();
  }, [setMessages]);

  useEffect(() => {
    if (loaded) localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
  }, [tasks, loaded]);

  // Persist chat and apply task changes made by the assistant
  useEffect(() => {
    if (!loaded) return;
    let latest: Task[] | null = null;
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      for (const part of msg.parts) {
        if (!part.type.startsWith("tool-")) continue;
        const p = part as ToolPart & { toolCallId: string; output?: { tasks?: Task[] } };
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

  // Speak finished assistant replies
  useEffect(() => {
    if (!loaded || status !== "ready") return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || spokenRef.current.has(last.id)) return;
    spokenRef.current.add(last.id);
    if (muted || typeof window === "undefined") return;
    const text = plainForSpeech(
      last.parts.map((p) => (p.type === "text" ? p.text : "")).join(" "),
    );
    if (!text) return;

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

    // Prefer the ElevenLabs "Matilda" voice; fall back to the browser voice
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
    return () => {
      cancelled = true;
    };
  }, [messages, status, loaded, muted]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    if (next) {
      window.speechSynthesis?.cancel();
      audioRef.current?.pause();
      audioRef.current = null;
      setSpeaking(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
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
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    let finalText = "";
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]!;
        t += res[0]?.transcript ?? "";
        if (res.isFinal) finalText = t;
      }
      setInput(t);
    };
    r.onerror = () => setListening(false);
    r.onend = () => {
      setListening(false);
      if (finalText.trim()) send(finalText);
    };
    recogRef.current = r;
    setListening(true);
    r.start();
  };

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
    stressed: accountability.overdue.length ? "Stressed · overdue tasks" : "Stressed · unfinished tasks",
  }[mood];

  const send = (text: string) => {
    if (!text.trim() || busy) return;
    setErrorText(null);
    sendMessage({ text });
    setInput("");
    textareaRef.current?.focus();
  };

  const addManualTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    setTasks((t) => [
      ...t,
      { id: crypto.randomUUID(), title: newTask.trim(), done: false, createdAt: new Date().toISOString() },
    ]);
    setNewTask("");
  };

  const resetChat = () => {
    setMessages([]);
    localStorage.removeItem(MSG_KEY);
    textareaRef.current?.focus();
  };

  const [chatOpen, setChatOpen] = useState(false);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  if (!chatOpen) {
    return (
      <Button
        variant="ghost"
        type="button"
        aria-label="Talk to AIVA"
        onClick={() => setChatOpen(true)}
        className="flex h-dvh w-full cursor-pointer items-center justify-center overflow-hidden rounded-none p-0 hover:bg-transparent"
      >
        <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} className="h-[90vmin] w-[90vmin]" />
      </Button>
    );
  }

  return (
    <div className="mx-auto flex h-dvh max-w-7xl flex-col gap-4 p-4 lg:flex-row lg:p-6">
      <main className="surface-panel flex min-h-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="size-14 p-0" type="button" aria-label="Back to AIVA" onClick={() => setChatOpen(false)}>
              <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} className="size-14" />
            </Button>
            <div>
              <h1 className="text-xl font-semibold leading-tight">AIVA</h1>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {moodLabel} · {today}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggleMute} aria-label={muted ? "Turn voice on" : "Mute voice"}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </Button>
            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={resetChat}>
                <RotateCcw className="size-4" /> Clear history
              </Button>
            )}
          </div>
        </header>

        {accountability.meltdown && (
          <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-3 border-b border-destructive/30 bg-destructive/10 px-5 py-3">
            <TriangleAlert className="size-5 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-destructive">{accountability.overdue.length ? `${accountability.overdue.length} overdue · AIVA is stressed` : `${accountability.unfinished.length} unfinished · AIVA is stressed`}</p>
              <p className="break-words">{(accountability.overdue[0] ?? accountability.unfinished[0])?.title} — finished, or still pending?</p>
            </div>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => send("Check in on my unfinished tasks, starting with overdue ones. Ask whether I've finished each task, one at a time. If not, ask for a realistic next step or new due date.")}>Check in</Button>
          </div>
        )}

        <Conversation className="min-h-0 flex-1">
          <ConversationContent className="mx-auto w-full max-w-3xl">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center gap-6 py-10 text-center">
                <AivaMascot moodClass={moodClass} meltdown={accountability.meltdown} className="size-36" />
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
                          <MessageResponse key={i}>{part.text}</MessageResponse>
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

      <aside className="surface-panel flex max-h-[40vh] flex-col overflow-hidden lg:max-h-none lg:w-80">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold">To-dos</h2>
          <p className="text-xs text-muted-foreground">
            {open.length} open · {done.length} done
          </p>
        </div>
        <form onSubmit={addManualTask} className="flex gap-2 px-4 pt-4">
          <Input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add a task…" />
          <Button type="submit" size="icon" aria-label="Add task">
            <Plus className="size-4" />
          </Button>
        </form>
        <ul className="flex-1 space-y-1 overflow-y-auto p-4">
          {tasks.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              Nothing yet. Add one here or ask AIVA.
            </li>
          )}
          {[...open, ...done].map((t) => (
            <li key={t.id} className="group flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted">
              <Checkbox
                aria-label={`Mark ${t.title} ${t.done ? "unfinished" : "done"}`}
                checked={t.done}
                className="mt-0.5"
                onCheckedChange={(v) =>
                  setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, done: v === true } : x)))
                }
              />
              <div className="min-w-0 flex-1">
                <p className={t.done ? "text-sm text-muted-foreground line-through" : "text-sm"}>{t.title}</p>
                {t.due && <p className={`text-xs ${accountability.overdue.some((task) => task.id === t.id) ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{accountability.overdue.some((task) => task.id === t.id) ? "Overdue" : "Due"} {t.due}</p>}
              </div>
              <button
                aria-label="Delete task"
                className="text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive"
                onClick={() => setTasks((all) => all.filter((x) => x.id !== t.id))}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
