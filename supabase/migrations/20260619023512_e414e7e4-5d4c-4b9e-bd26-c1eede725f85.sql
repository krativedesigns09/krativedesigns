
ALTER TABLE public.resumes ADD COLUMN IF NOT EXISTS template_id TEXT NOT NULL DEFAULT 'classic';

ALTER TABLE public.payment_requests
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;

-- Make transaction_id optional going forward (some users only provide UPI + screenshot)
ALTER TABLE public.payment_requests ALTER COLUMN transaction_id DROP NOT NULL;
