
-- Add manual_override and source tracking to portfolio_holdings
ALTER TABLE public.portfolio_holdings
ADD COLUMN IF NOT EXISTS manual_override boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS source_article_index integer,
ADD COLUMN IF NOT EXISTS source_text text,
ADD COLUMN IF NOT EXISTS data_type text DEFAULT 'explicit',
ADD COLUMN IF NOT EXISTS position_pct_range jsonb,
ADD COLUMN IF NOT EXISTS cost_status text DEFAULT 'unknown',
ADD COLUMN IF NOT EXISTS manual_note text,
ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- Import logs table for audit trail
CREATE TABLE IF NOT EXISTS public.import_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  article_date text,
  article_title text,
  source_filename text,
  import_type text NOT NULL DEFAULT 'single',
  stats_new integer DEFAULT 0,
  stats_updated integer DEFAULT 0,
  stats_skipped integer DEFAULT 0,
  stats_conflict integer DEFAULT 0,
  changes jsonb DEFAULT '[]'::jsonb,
  is_undone boolean DEFAULT false,
  undo_at timestamptz
);

ALTER TABLE public.import_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own import logs" ON public.import_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own import logs" ON public.import_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own import logs" ON public.import_logs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own import logs" ON public.import_logs FOR DELETE TO authenticated USING (auth.uid() = user_id);
