-- Raiho — Migrasi: konfigurasi AI per user (sinkron antar perangkat)
-- Jalankan di Supabase SQL Editor setelah raiho_schema.sql.
-- Tabel ini menyimpan currentProvider + providers (openai, gemini, claude) dengan apiKey dan model.

-- =============================================================================
-- Tabel raiho_user_ai_config (satu baris per user)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.raiho_user_ai_config (
  user_id UUID PRIMARY KEY REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  config JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.raiho_user_ai_config IS 'Konfigurasi AI (API key + model per provider) per user, untuk sinkronisasi antar perangkat.';

CREATE INDEX IF NOT EXISTS idx_raiho_user_ai_config_user ON public.raiho_user_ai_config(user_id);

ALTER TABLE public.raiho_user_ai_config ENABLE ROW LEVEL SECURITY;

-- Hanya user sendiri yang boleh baca/insert/update
CREATE POLICY "raiho_user_ai_config_select_own"
  ON public.raiho_user_ai_config FOR SELECT
  USING (current_raiho_user_id() = user_id);

CREATE POLICY "raiho_user_ai_config_insert_own"
  ON public.raiho_user_ai_config FOR INSERT
  WITH CHECK (current_raiho_user_id() = user_id);

CREATE POLICY "raiho_user_ai_config_update_own"
  ON public.raiho_user_ai_config FOR UPDATE
  USING (current_raiho_user_id() = user_id);

CREATE POLICY "raiho_user_ai_config_delete_own"
  ON public.raiho_user_ai_config FOR DELETE
  USING (current_raiho_user_id() = user_id);

-- Trigger updated_at
CREATE OR REPLACE FUNCTION public.raiho_user_ai_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS raiho_user_ai_config_updated ON public.raiho_user_ai_config;
CREATE TRIGGER raiho_user_ai_config_updated
  BEFORE UPDATE ON public.raiho_user_ai_config
  FOR EACH ROW EXECUTE PROCEDURE public.raiho_user_ai_config_updated_at();
