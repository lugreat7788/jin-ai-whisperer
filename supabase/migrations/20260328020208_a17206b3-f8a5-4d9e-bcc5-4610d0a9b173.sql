
ALTER TABLE public.portfolio_holdings
ADD COLUMN IF NOT EXISTS confidence_level text DEFAULT 'unknown',
ADD COLUMN IF NOT EXISTS source_date text,
ADD COLUMN IF NOT EXISTS holding_logic text,
ADD COLUMN IF NOT EXISTS cost_history jsonb DEFAULT '[]'::jsonb;
