CREATE TABLE public.parsed_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid REFERENCES public.parsed_notes(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  order_id text NOT NULL,
  symbol text NOT NULL,
  side text NOT NULL CHECK (side IN ('BUY', 'SELL')),
  trigger_price numeric NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'TRIGGERED', 'SUGGESTED')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.parsed_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own orders" ON public.parsed_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own orders" ON public.parsed_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own orders" ON public.parsed_orders FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own orders" ON public.parsed_orders FOR DELETE TO authenticated USING (auth.uid() = user_id);