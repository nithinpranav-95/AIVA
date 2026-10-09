CREATE TABLE public.user_stores (
  user_id uuid PRIMARY KEY,
  tasks jsonb NOT NULL DEFAULT '[]'::jsonb,
  reminders jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_stores TO authenticated;
GRANT ALL ON public.user_stores TO service_role;
ALTER TABLE public.user_stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own store select" ON public.user_stores FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own store insert" ON public.user_stores FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own store update" ON public.user_stores FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own store delete" ON public.user_stores FOR DELETE TO authenticated USING (auth.uid() = user_id);
ALTER TABLE public.user_stores REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_stores;