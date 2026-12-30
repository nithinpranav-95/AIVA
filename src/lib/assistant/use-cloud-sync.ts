import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import type { Task } from "./tasks";
import type { DailyReminder } from "./reminders";
import type { Win } from "./rewards";
import { mergeById } from "./sync-merge";

type Status = "signed-out" | "syncing" | "synced" | "error";

/** A recorded Articulation Practice speech. Speeches are only ever added, so sync always unions them. */
export type PracticeEntry = { id: string; date: string; time: string; word: string; speech: string; seconds: number };

/** Keeps tasks, reminders, practice speeches and finished-task wins in the signed-in user's Lovable Cloud row, live across devices. */
export function useCloudSync(opts: {
  loaded: boolean;
  tasks: Task[];
  reminders: DailyReminder[];
  practiceLog: PracticeEntry[];
  wins: Win[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
  setReminders: Dispatch<SetStateAction<DailyReminder[]>>;
  setPracticeLog: Dispatch<SetStateAction<PracticeEntry[]>>;
  setWins: Dispatch<SetStateAction<Win[]>>;
}) {
  const { loaded, tasks, reminders, practiceLog, wins, setTasks, setReminders, setPracticeLog, setWins } = opts;
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("signed-out");
  const [ready, setReady] = useState(false);
  const clientId = useRef(crypto.randomUUID());
  const lastSynced = useRef<string>("");
  const latest = useRef({ tasks, reminders, practiceLog, wins });
  latest.current = { tasks, reminders, practiceLog, wins };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Initial pull + merge when a user is known
  useEffect(() => {
    if (!loaded || !user) {
      setReady(false);
      if (!user) setStatus("signed-out");
      return;
    }
    let cancelled = false;
    setStatus("syncing");
    (async () => {
      const { data, error } = await supabase
        .from("user_stores")
        .select("tasks, reminders, practice_log, wins")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) return setStatus("error");
      const t = mergeById((data?.tasks as Task[]) ?? [], latest.current.tasks);
      const r = mergeById((data?.reminders as DailyReminder[]) ?? [], latest.current.reminders);
      const p = mergeById((data?.practice_log as PracticeEntry[]) ?? [], latest.current.practiceLog);
      const w = mergeById((data?.wins as Win[]) ?? [], latest.current.wins);
      setTasks(t);
      setReminders(r);
      setPracticeLog(p);
      setWins(w);
      const { error: upErr } = await supabase.from("user_stores").upsert({
        user_id: user.id,
        tasks: t as never,
        reminders: r as never,
        practice_log: p as never,
        wins: w as never,
        client_id: clientId.current,
        updated_at: new Date().toISOString(),
      });
      if (cancelled) return;
      lastSynced.current = JSON.stringify({ tasks: t, reminders: r, practiceLog: p, wins: w });
      setStatus(upErr ? "error" : "synced");
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loaded, user, setTasks, setReminders, setPracticeLog, setWins]);

  // Push local changes (debounced)
  useEffect(() => {
    if (!ready || !user) return;
    const snapshot = JSON.stringify({ tasks, reminders, practiceLog, wins });
    if (snapshot === lastSynced.current) return;
    const h = setTimeout(async () => {
      setStatus("syncing");
      const { error } = await supabase.from("user_stores").upsert({
        user_id: user.id,
        tasks: tasks as never,
        reminders: reminders as never,
        practice_log: practiceLog as never,
        wins: wins as never,
        client_id: clientId.current,
        updated_at: new Date().toISOString(),
      });
      if (!error) lastSynced.current = snapshot;
      setStatus(error ? "error" : "synced");
    }, 600);
    return () => clearTimeout(h);
  }, [tasks, reminders, practiceLog, wins, ready, user]);

  // Live updates from other devices
  useEffect(() => {
    if (!ready || !user) return;
    const channel = supabase
      .channel(`user_store_${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_stores", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const row = payload.new as { tasks?: Task[]; reminders?: DailyReminder[]; practice_log?: PracticeEntry[]; wins?: Win[]; client_id?: string };
          if (!row || row.client_id === clientId.current) return;
          const t = row.tasks ?? [];
          const r = row.reminders ?? [];
          const cloudSpeeches = row.practice_log ?? [];
          const cloudWins = row.wins ?? [];
          // Speeches are never replaced: anything recorded here but missing in the cloud is kept and pushed back.
          const p = mergeById(cloudSpeeches, latest.current.practiceLog);
          lastSynced.current = JSON.stringify({ tasks: t, reminders: r, practiceLog: cloudSpeeches, wins: cloudWins });
          setTasks(t);
          setReminders(r);
          setPracticeLog(p);
          setWins(mergeById(cloudWins, latest.current.wins));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ready, user, setTasks, setReminders, setPracticeLog, setWins]);

  const signIn = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
      extraParams: {
        scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar.events",
        access_type: "offline",
        prompt: "consent",
      },
    });
    if (result.error) setStatus("error");
  };
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { user, status, signIn, signOut };
}
