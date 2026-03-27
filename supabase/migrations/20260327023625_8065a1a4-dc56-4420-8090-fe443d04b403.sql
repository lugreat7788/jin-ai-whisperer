
CREATE TABLE public.parsed_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT '未命名笔记',
  source_filename TEXT,
  parsed_json JSONB,
  parsed_markdown TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.parsed_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own parsed notes"
  ON public.parsed_notes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own parsed notes"
  ON public.parsed_notes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own parsed notes"
  ON public.parsed_notes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
