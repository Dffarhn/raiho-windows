-- Raiho — Skema database untuk fitur grup online (prefix raiho_)
-- Tidak memakai auth.users; autentikasi dikelola aplikasi.
-- Jalankan di Supabase SQL Editor (Dashboard → SQL Editor → New query).

-- =============================================================================
-- 1. Helper: user saat ini (untuk RLS)
-- Aplikasi/backend harus set: SELECT set_config('app.raiho_user_id', '<uuid>', true);
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_raiho_user_id()
RETURNS UUID AS $$
  SELECT NULLIF(TRIM(current_setting('app.raiho_user_id', true)), '')::UUID;
$$ LANGUAGE SQL STABLE;

-- =============================================================================
-- 2. Tabel raiho_users (user + profil; auth dikelola aplikasi)
-- =============================================================================

CREATE TABLE public.raiho_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.raiho_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "raiho_users_read_own" ON public.raiho_users
  FOR SELECT USING (current_raiho_user_id() = id);

CREATE POLICY "raiho_users_update_own" ON public.raiho_users
  FOR UPDATE USING (current_raiho_user_id() = id);

CREATE POLICY "raiho_users_insert_anon" ON public.raiho_users
  FOR INSERT WITH CHECK (true);

-- =============================================================================
-- 3. Tabel raiho_groups (grup online)
-- =============================================================================

CREATE TABLE public.raiho_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.raiho_groups ENABLE ROW LEVEL SECURITY;

-- Policy read_members ditambah di bawah (setelah raiho_group_members ada)

CREATE POLICY "raiho_groups_update_creator" ON public.raiho_groups
  FOR UPDATE USING (created_by = current_raiho_user_id());

CREATE POLICY "raiho_groups_delete_creator" ON public.raiho_groups
  FOR DELETE USING (created_by = current_raiho_user_id());

CREATE POLICY "raiho_groups_insert_auth" ON public.raiho_groups
  FOR INSERT WITH CHECK (current_raiho_user_id() = created_by);

-- =============================================================================
-- 4. Tabel raiho_group_members (keanggotaan & share; maks. 5 per grup)
-- =============================================================================

CREATE TABLE public.raiho_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_raiho_group_members_group ON public.raiho_group_members(group_id);
CREATE INDEX idx_raiho_group_members_user ON public.raiho_group_members(user_id);

ALTER TABLE public.raiho_group_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "raiho_group_members_read" ON public.raiho_group_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.raiho_group_members gm
      WHERE gm.group_id = raiho_group_members.group_id AND gm.user_id = current_raiho_user_id()
    )
  );

CREATE POLICY "raiho_group_members_insert_owner" ON public.raiho_group_members
  FOR INSERT WITH CHECK (
    (SELECT role FROM public.raiho_group_members WHERE group_id = raiho_group_members.group_id AND user_id = current_raiho_user_id()) = 'owner'
    AND (SELECT count(*) FROM public.raiho_group_members WHERE group_id = raiho_group_members.group_id) < 5
  );

CREATE POLICY "raiho_group_members_delete" ON public.raiho_group_members
  FOR DELETE USING (
    user_id = current_raiho_user_id()
    OR EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_group_members.group_id AND gm.user_id = current_raiho_user_id() AND gm.role = 'owner')
  );

-- Policy raiho_groups SELECT (butuh raiho_group_members sudah ada)
CREATE POLICY "raiho_groups_read_members" ON public.raiho_groups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.raiho_group_members gm
      WHERE gm.group_id = raiho_groups.id AND gm.user_id = current_raiho_user_id()
    )
  );

-- =============================================================================
-- 5. Tabel raiho_notes (note per grup online)
-- =============================================================================

CREATE TABLE public.raiho_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.raiho_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_raiho_notes_group ON public.raiho_notes(group_id);
CREATE INDEX idx_raiho_notes_updated ON public.raiho_notes(group_id, updated_at DESC);

ALTER TABLE public.raiho_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "raiho_notes_read" ON public.raiho_notes
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_notes.group_id AND gm.user_id = current_raiho_user_id())
  );

CREATE POLICY "raiho_notes_insert" ON public.raiho_notes
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_notes.group_id AND gm.user_id = current_raiho_user_id())
  );

CREATE POLICY "raiho_notes_update" ON public.raiho_notes
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_notes.group_id AND gm.user_id = current_raiho_user_id())
  );

CREATE POLICY "raiho_notes_delete" ON public.raiho_notes
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_notes.group_id AND gm.user_id = current_raiho_user_id())
  );

-- =============================================================================
-- 6. Tabel raiho_boards (board Kanban per grup; opsional)
-- =============================================================================

CREATE TABLE public.raiho_boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL UNIQUE REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{"columns":[]}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_raiho_boards_group ON public.raiho_boards(group_id);

ALTER TABLE public.raiho_boards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "raiho_boards_read" ON public.raiho_boards
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_boards.group_id AND gm.user_id = current_raiho_user_id())
  );

CREATE POLICY "raiho_boards_all" ON public.raiho_boards
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_boards.group_id AND gm.user_id = current_raiho_user_id())
  );

-- =============================================================================
-- Tabel raiho_user_ai_config (konfigurasi AI per user, sinkron antar perangkat)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.raiho_user_ai_config (
  user_id UUID PRIMARY KEY REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  config JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.raiho_user_ai_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "raiho_user_ai_config_select_own" ON public.raiho_user_ai_config
  FOR SELECT USING (current_raiho_user_id() = user_id);
CREATE POLICY "raiho_user_ai_config_insert_own" ON public.raiho_user_ai_config
  FOR INSERT WITH CHECK (current_raiho_user_id() = user_id);
CREATE POLICY "raiho_user_ai_config_update_own" ON public.raiho_user_ai_config
  FOR UPDATE USING (current_raiho_user_id() = user_id);
CREATE POLICY "raiho_user_ai_config_delete_own" ON public.raiho_user_ai_config
  FOR DELETE USING (current_raiho_user_id() = user_id);
