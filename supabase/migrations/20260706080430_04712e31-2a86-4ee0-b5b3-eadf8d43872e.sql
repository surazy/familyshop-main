ALTER TABLE public.expense_categories
  ADD COLUMN IF NOT EXISTS is_fixed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS default_amount numeric NOT NULL DEFAULT 0;