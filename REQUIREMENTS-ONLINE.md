# Raiho — Requirement: Grup Online, Berbagi & Sinkronisasi

Dokumen requirement untuk fitur **grup online**, **berbagi grup dengan tim** (maks. 5 orang), dan **sinkronisasi antar perangkat** (akun sama di laptop & mobile). Gunakan sebagai acuan sebelum dan saat implementasi.

---

## 1. Tujuan

- User bisa memilih saat **buat grup**: **hanya di perangkat (lokal)** atau **online (cloud)**.
- Grup **online** disimpan di Supabase; bisa **di-share** ke orang lain (undang anggota, maks. 5 orang per grup).
- **Akun yang sama** (mis. Akun A) dipakai di **laptop** dan **handphone**; grup **online** dan note di dalamnya **sinkron** di semua perangkat (data dari cloud).
- Gambar dan workflow (yang disimpan sebagai gambar) untuk grup online disimpan di **Supabase Storage**; direferensikan lewat URL di isi note.

---

## 2. Alur Pengguna (Ringkas)

| Tahap | Deskripsi |
|-------|------------|
| Install & buka | User install Raiho, buka app. |
| Pilihan awal | **"Masuk"** (login/daftar) atau **"Gunakan tanpa akun"** (hanya fitur lokal). |
| Login / Daftar | Username + password; autentikasi dikelola aplikasi (tabel `raiho_users`), **tanpa** Supabase Auth / `auth.users`. |
| Dashboard | Setelah login: tampil gabungan **grup lokal** (dari root folder) dan **grup online** (dari Supabase). |
| Buat grup | Pilih **"Hanya di perangkat ini"** (lokal) atau **"Online – bagikan dengan tim"** (online). Lokal = folder di disk; online = grup dibuat di Supabase. |
| Grup lokal | Seperti sekarang: note & gambar di folder komputer, tidak sync. |
| Grup online | Note & metadata di Supabase; gambar/workflow di Storage; bisa di-share & sync. |
| Berbagi grup | Untuk grup online: undang anggota (username/email); batas **maks. 5 anggota** per grup. |
| Sinkron perangkat | Akun A di laptop dan Akun A di HP: grup online & note-nya **sinkron** (baca/tulis dari cloud). |

---

## 3. Skema Database (Supabase / PostgreSQL)

**Tidak memakai Supabase Auth / `auth.users`** (karena instance Supabase dipakai bersama). Semua tabel aplikasi memakai **prefix `raiho_`** agar tidak tercampur dengan proyek lain. Autentikasi (login/daftar) dikelola aplikasi dan disimpan di tabel `raiho_users`.

| Tabel | Deskripsi |
|-------|-----------|
| `raiho_users` | User & auth (username, password_hash, email, profil); satu sumber identitas. |
| `raiho_groups` | Grup online. |
| `raiho_group_members` | Keanggotaan & share (maks. 5). |
| `raiho_notes` | Note per grup online. |
| `raiho_boards` | Board Kanban per grup (opsional). |

### 3.0 Helper RLS: user saat ini

Karena tidak pakai `auth.users`, RLS memakai **session variable** `app.raiho_user_id` yang diset oleh aplikasi/backend sebelum query. Fungsi helper:

```sql
-- Panggil sekali per sesi (oleh backend/Edge Function atau RPC) setelah validasi login.
-- Contoh: SELECT set_config('app.raiho_user_id', 'uuid-user-di-sini', true);

CREATE OR REPLACE FUNCTION public.current_raiho_user_id()
RETURNS UUID AS $$
  SELECT NULLIF(TRIM(current_setting('app.raiho_user_id', true)), '')::UUID;
$$ LANGUAGE SQL STABLE;

-- Di policy RLS gunakan current_raiho_user_id() menggantikan current_raiho_user_id().
```

Aplikasi/backend harus memvalidasi session (token/login) lalu menyetel `app.raiho_user_id` di koneksi yang sama yang dipakai untuk query (mis. lewat Edge Function atau RPC yang jalankan `set_config` lalu query).

### 3.1 Tabel `public.raiho_users`

User sekaligus profil; satu tabel untuk auth + tampilan. **Tidak ada referensi ke `auth.users`.**

```sql
-- raiho_users: satu baris per user; auth dikelola aplikasi
CREATE TABLE public.raiho_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT,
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
```

- **id** = UUID unik per user (bukan dari Supabase Auth).
- **username** = unik, untuk login dan undang oleh username.
- **password_hash** = hash password (bcrypt/argon2); jangan simpan plain text.
- **email** = opsional; bisa untuk pemulihan atau invite.
- **display_name**, **avatar_url** = opsional.

---

### 3.2 Tabel `public.raiho_groups`

Hanya **grup online**. Grup lokal tidak disimpan di sini (tetap folder di disk).

```sql
CREATE TABLE public.raiho_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.raiho_groups ENABLE ROW LEVEL SECURITY;

-- Hanya anggota grup yang bisa SELECT
CREATE POLICY "raiho_groups_read_members" ON public.raiho_groups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.raiho_group_members gm
      WHERE gm.group_id = raiho_groups.id AND gm.user_id = current_raiho_user_id()
    )
  );

-- Hanya creator yang bisa UPDATE/DELETE (atau sesuaikan: admin = created_by)
CREATE POLICY "raiho_groups_update_creator" ON public.raiho_groups
  FOR UPDATE USING (created_by = current_raiho_user_id());
CREATE POLICY "raiho_groups_delete_creator" ON public.raiho_groups
  FOR DELETE USING (created_by = current_raiho_user_id());

-- Insert: hanya user terauth yang bisa buat grup (created_by = current_raiho_user_id())
CREATE POLICY "raiho_groups_insert_auth" ON public.raiho_groups
  FOR INSERT WITH CHECK (current_raiho_user_id() = created_by);
```

- **created_by** = user yang membuat grup (otomatis jadi anggota).

---

### 3.3 Tabel `public.raiho_group_members`

Keanggotaan grup online; sekaligus dipakai untuk **share** (undang orang) dan batas **maks. 5 anggota**.

```sql
CREATE TABLE public.raiho_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.raiho_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',  -- 'owner' | 'member'
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_raiho_group_members_group ON public.raiho_group_members(group_id);
CREATE INDEX idx_raiho_group_members_user ON public.raiho_group_members(user_id);

ALTER TABLE public.raiho_group_members ENABLE ROW LEVEL SECURITY;

-- Baca: hanya anggota grup
CREATE POLICY "raiho_group_members_read" ON public.raiho_group_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.raiho_group_members gm
      WHERE gm.group_id = raiho_group_members.group_id AND gm.user_id = current_raiho_user_id()
    )
  );

-- Insert (undang): hanya owner/creator yang bisa menambah anggota; batas 5 enforced di app atau trigger
CREATE POLICY "raiho_group_members_insert_owner" ON public.raiho_group_members
  FOR INSERT WITH CHECK (
    (SELECT role FROM public.raiho_group_members WHERE group_id = raiho_group_members.group_id AND user_id = current_raiho_user_id()) = 'owner'
    AND (SELECT count(*) FROM public.raiho_group_members WHERE group_id = raiho_group_members.group_id) < 5
  );

-- Delete: leave grup atau owner hapus anggota (sesuai kebijakan)
CREATE POLICY "raiho_group_members_delete" ON public.raiho_group_members
  FOR DELETE USING (
    user_id = current_raiho_user_id()
    OR EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_group_members.group_id AND gm.user_id = current_raiho_user_id() AND gm.role = 'owner')
  );
```

- **role**: `owner` (creator) / `member`.
- Batas 5: bisa ditegakkan di **RLS** (policy di atas hanya ilustrasi) atau di **application logic** (sebelum insert, cek `COUNT(*)` untuk `group_id`).

---

### 3.4 Tabel `public.raiho_notes`

Note untuk **grup online** saja. Satu note = satu baris.

```sql
CREATE TABLE public.raiho_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',   -- HTML, termasuk <img src="https://...storage..."> untuk gambar/workflow
  created_by UUID REFERENCES public.raiho_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_raiho_notes_group ON public.raiho_notes(group_id);
CREATE INDEX idx_raiho_notes_updated ON public.raiho_notes(group_id, updated_at DESC);

ALTER TABLE public.raiho_notes ENABLE ROW LEVEL SECURITY;

-- Hanya anggota grup yang bisa CRUD note di grup itu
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
```

- **content**: HTML isi note. Gambar dan workflow (yang sudah jadi gambar) pakai **URL Supabase Storage** di `src`, bukan `note-asset://`.

---

### 3.5 Tabel `public.raiho_boards` (opsional)

Untuk **board Kanban** per grup online; satu board per grup.

```sql
CREATE TABLE public.raiho_boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL UNIQUE REFERENCES public.raiho_groups(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{"columns":[]}',  -- struktur kanban (Backlog, In Progress, Review, Done + tasks)
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_raiho_boards_group ON public.raiho_boards(group_id);

ALTER TABLE public.raiho_boards ENABLE ROW LEVEL SECURITY;

-- Kebijakan sama seperti notes: hanya anggota grup yang bisa baca/update
CREATE POLICY "raiho_boards_read" ON public.raiho_boards
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_boards.group_id AND gm.user_id = current_raiho_user_id())
  );
CREATE POLICY "raiho_boards_all" ON public.raiho_boards
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.raiho_group_members gm WHERE gm.group_id = raiho_boards.group_id AND gm.user_id = current_raiho_user_id())
  );
```

- **data**: JSON struktur kolom + task (sesuai format board yang dipakai di app saat ini).

---

## 4. Supabase Storage (Gambar & Workflow)

- **Bucket**: mis. `note-assets` (private disarankan; akses lewat signed URL atau policy).
- **Path**: `{group_id}/{note_id}/{filename}` atau `{group_id}/{asset_id}.png` agar unik dan per-group.
- **Alur**:
  - Paste gambar / simpan workflow → upload file ke Storage → dapat **URL** (public atau signed).
  - Simpan **URL** tersebut di `raiho_notes.content` (di dalam tag `<img src="...">`).
- **RLS Storage**: hanya anggota grup (cek lewat `raiho_group_members`) yang boleh read/write object di path `{group_id}/...`.

Tidak perlu tabel terpisah untuk “dokumen” gambar/workflow; cukup file di Storage + referensi URL di HTML note.

---

## 5. Berbagi Grup (Share)

- **Undang anggota**: dari dalam grup online, pilih “Undang” / “Invite” → input **username** atau **email** (yang terdaftar di Supabase).
- Cari user dari `raiho_users`; tambah baris di `raiho_group_members` dengan `role = 'member'`.
- **Batas**: sebelum insert, cek `COUNT(*)` untuk `group_id`; jika sudah 5, tolak dan tampilkan pesan “Tim ini sudah penuh (maks. 5 orang)”.
- Undangan bisa dibuat “pending” (opsional): tabel `raiho_group_invites` (group_id, invited_user_id, invited_by, status) dan baru insert `raiho_group_members` saat invite diterima.

---

## 6. Sinkronisasi Antar Perangkat (Akun A di Laptop & HP)

- **Prinsip**: Grup **online** dan **note** (termasuk isi) disimpan hanya di Supabase + Storage. **Tidak** disimpan di file lokal (kecuali cache opsional).
- **Akun A** = satu user di `raiho_users` (id). Di laptop dan HP, login dengan akun yang sama.
- **Laptop**: app baca/lihat grup online & note dari **API Supabase** (dan Storage untuk gambar).
- **HP (app mobile nanti)**: app baca/lihat grup online & note dari **API Supabase** yang sama.
- **Sync** = tidak ada “sync engine” khusus; yang dipakai adalah **sumber tunggal** (Supabase). Setiap perangkat selalu baca terbaru dari server (list grup, list note, isi note, board). Edit di satu perangkat langsung tersimpan ke Supabase sehingga perangkat lain akan melihat data terbaru saat refresh atau pakai Realtime.

Untuk **realtime** (tanpa refresh manual): pakai **Supabase Realtime** (subscribe perubahan pada `raiho_notes` / `raiho_boards` untuk grup yang sedang dibuka).

---

## 7. Ringkasan Skema (prefix `raiho_`)

| Tabel / Fitur | Fungsi |
|---------------|--------|
| **raiho_users** | User & auth (username, password_hash, email, display_name, avatar); tidak pakai auth.users. |
| **raiho_groups** | Grup online saja; name, created_by. |
| **raiho_group_members** | Share grup; maks. 5 anggota; role owner/member. |
| **raiho_notes** | Note per grup online; title, content (HTML + URL gambar). |
| **raiho_boards** | Satu board (JSON) per grup online; opsional. |
| **Storage** | Bucket `note-assets`; path per group_id; gambar & workflow. |

---

## 8. Upload Dokumen Requirement (MD)

- Dokumen requirement ini (**REQUIREMENTS-ONLINE.md**) adalah referensi untuk fitur “onlinekan” grup.
- Sebelum mulai coding, pastikan skema di atas sudah dibuat di Supabase (migrasi SQL), bucket Storage dibuat, dan RLS/policy diuji.
- Alur implementasi disarankan: Auth (raiho_users) → raiho_groups + raiho_group_members → raiho_notes (CRUD) → upload gambar ke Storage & simpan URL di content → raiho_boards (opsional) → undang anggota & batas 5 → Realtime (opsional).

---

*Terakhir diperbarui: untuk pengembangan Raiho — Grup Online, Berbagi & Sinkronisasi.*
