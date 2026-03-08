# Setup Supabase untuk Raiho (Grup Online)

Panduan singkat hal yang harus disetting di Supabase agar fitur grup online Raiho bisa dipakai. **Raiho tidak memakai Supabase Auth (`auth.users`)**, jadi semua auth (login/daftar) dikelola aplikasi dan data user disimpan di tabel `raiho_users`.

---

## 1. Buat project Supabase

1. Buka [supabase.com](https://supabase.com) → login/daftar.
2. **New project** → pilih organisasi, isi **Name** (mis. `raiho`), **Database password** (simpan aman), pilih region.
3. Tunggu sampai project selesai dibuat.

---

## 2. Jalankan skema SQL

1. Di dashboard Supabase: **SQL Editor** → **New query**.
2. Buka file **`supabase/raiho_schema.sql`** di repo ini, salin seluruh isinya.
3. Paste ke SQL Editor → klik **Run** (atau Ctrl+Enter).
4. Pastikan tidak ada error. Output akan menampilkan “Success” untuk tiap perintah.

Auth memakai **email** sebagai identifier utama (login & daftar = email + password). Kolom `raiho_users.email` UNIQUE NOT NULL, `username` opsional.

Skema ini membuat:

- Fungsi **`current_raiho_user_id()`** (helper untuk RLS).
- Tabel: **`raiho_users`**, **`raiho_groups`**, **`raiho_group_members`**, **`raiho_notes`**, **`raiho_boards`**, **`raiho_user_ai_config`** (konfigurasi AI per user, sinkron antar perangkat).
- RLS (Row Level Security) dan policy untuk setiap tabel.

**Jika project sudah punya skema lama tanpa tabel AI config:** jalankan **`supabase/raiho_ai_config_migration.sql`** di SQL Editor untuk menambah tabel `raiho_user_ai_config` (konfigurasi AI sinkron antar perangkat).

**Jika project sudah jalan dengan skema lama (username NOT NULL, email nullable):** pastikan setiap baris `raiho_users` punya email (boleh sementara: `UPDATE raiho_users SET email = username || '@local' WHERE email IS NULL;`). Lalu di SQL Editor:

```sql
ALTER TABLE public.raiho_users ALTER COLUMN username DROP NOT NULL;
ALTER TABLE public.raiho_users ALTER COLUMN email SET NOT NULL;
ALTER TABLE public.raiho_users ADD CONSTRAINT raiho_users_email_key UNIQUE (email);
```

---

## 3. Ambil URL dan API keys

1. Di dashboard: **Project Settings** (ikon gear) → **API**.
2. Catat:
   - **Project URL** (mis. `https://xxxxx.supabase.co`) → dipakai sebagai `SUPABASE_URL`.
   - **anon public** key → dipakai sebagai `SUPABASE_ANON_KEY` (untuk akses dari client/app).
   - **service_role** key → rahasia; hanya untuk backend/Edge Function yang memvalidasi user lalu set `app.raiho_user_id`. Jangan dipakai di frontend.

Di aplikasi Raiho:

- **Untuk distribusi (exe/installer):** Set env `RAIHO_SUPABASE_URL` dan `RAIHO_SUPABASE_ANON_KEY` saat menjalankan app (mis. lewat shortcut atau build). Pengguna akhir tidak perlu isi URL/Key; mereka hanya masuk dengan username & password. Rahasia tetap di sisi pengembang.
- **Untuk development:** Bisa isi URL & Anon Key di Pengaturan → Online, atau set env yang sama.

---

## 4. Storage: bucket untuk gambar & workflow

1. Di dashboard: **Storage** → **New bucket**.
2. **Name**: `note-assets` (atau nama lain, sesuaikan di kode).
3. **Public bucket**: bisa **Off** (private, akses pakai signed URL atau policy) atau **On** jika ingin URL langsung tanpa signed URL.
4. **Create bucket**.

Agar hanya anggota grup yang bisa akses file di path grup mereka:

1. Buka bucket **note-assets** → **Policies**.
2. **New policy** → pilih template atau custom.
3. Contoh policy (sesuaikan dengan kebutuhan):
   - **SELECT (read)**: allow jika user punya akses ke grup (bisa pakai fungsi yang cek `raiho_group_members`). Di Storage, policy biasanya pakai `auth.uid()`; karena Raiho tidak pakai `auth.users`, akses ke Storage biasanya lewat **signed URL** yang dibuat oleh backend/Edge Function setelah cek keanggotaan grup, atau pakai service role untuk generate URL.
   - **INSERT/UPDATE (upload)**: allow untuk path `{group_id}/*` jika user adalah anggota grup (validasi di backend/Edge Function lalu upload pakai service role atau custom policy).

**Praktis untuk sekarang**: buat bucket; akses baca/tulis dari aplikasi bisa lewat **service_role** di backend yang sudah memvalidasi session dan keanggotaan grup, lalu generate **signed URL** untuk dibuka di client.

---

## 5. Login & konteks user

- **Registrasi**: Policy `raiho_users_insert_anon` mengizinkan insert tanpa konteks user. Endpoint registrasi (backend/Edge Function) bisa insert ke `raiho_users` dengan `password_hash` (bcrypt/argon2).
- **Login**: Seleksi user by `username` untuk cek password dilindungi RLS (hanya `current_raiho_user_id() = id`). Jadi **login harus lewat backend/Edge Function** yang memakai **service_role** (atau role yang bisa baca semua baris) untuk: `SELECT id, password_hash FROM raiho_users WHERE username = $1`, verifikasi password, lalu buat session/token dan untuk tiap request berikutnya set `app.raiho_user_id` ke `id` user tersebut.

---

## 6. Konteks user untuk RLS (`app.raiho_user_id`)

RLS memakai fungsi **`current_raiho_user_id()`**, yang membaca session variable **`app.raiho_user_id`**. Variable ini harus diset **per koneksi/sesi** sebelum query ke tabel `raiho_*`.

Opsi:

- **A) Backend/Edge Function (disarankan)**  
  Setelah validasi login (cek `raiho_users`, password hash), backend memanggil sekali per request/sesi:
  ```sql
  SELECT set_config('app.raiho_user_id', '<user_id_uuid>', true);
  ```
  Lalu di koneksi yang sama jalankan query ke `raiho_groups`, `raiho_notes`, dll. Semua query itu akan memakai RLS dengan user tersebut.

- **B) RPC di Supabase**  
  Buat fungsi RPC yang menerima `user_id` (dan token/session yang divalidasi), lalu di dalam fungsi panggil `set_config('app.raiho_user_id', user_id, true)` dan jalankan operasi yang dibutuhkan. Client memanggil RPC ini, bukan akses langsung ke tabel.

- **C) Service role + filter di aplikasi**  
  Jika semua akses dari backend dengan **service_role** key, RLS bisa di-bypass. Keamanan dengan cara selalu filter `WHERE ... AND user_id = ...` atau cek keanggotaan grup di kode aplikasi.

---

## 7. Ringkasan checklist

| Langkah | Yang dilakukan |
|--------|----------------|
| 1 | Buat project Supabase, simpan database password. |
| 2 | SQL Editor → jalankan **`supabase/raiho_schema.sql`**. |
| 3 | Project Settings → API: catat **Project URL**, **anon** key, **service_role** key. |
| 4 | Storage → buat bucket **note-assets**; atur public/private dan policy sesuai kebutuhan. |
| 5 | Edge Functions: set secret **RAIHO_JWT_SECRET**, deploy **raiho-login**, **raiho-register**, **raiho-groups**, **raiho-notes**, **raiho-ai-config** (lihat §8). |
| 6 | Di aplikasi: set **SUPABASE_URL**, **SUPABASE_ANON_KEY**; panggil Edge Functions untuk login/register dan akses groups/notes dengan token. |

---

## 8. Edge Functions (login, register, groups, notes)

Raiho memakai **Edge Functions** untuk auth dan akses data. Semua function memakai **service_role** dan memvalidasi JWT custom (bukan Supabase Auth).

### 8.1 Secret yang wajib

Di dashboard: **Project Settings** → **Edge Functions** → **Secrets** (atau lewat CLI):

| Secret | Deskripsi |
|--------|-----------|
| `RAIHO_JWT_SECRET` | String rahasia untuk tanda-tangan JWT (min 32 karakter). Generate: `openssl rand -base64 32` |

CLI:

```bash
supabase secrets set RAIHO_JWT_SECRET="isi-string-rahasia-min-32-karakter"
```

### 8.2 Deploy Edge Functions

**Opsi A – Dari UI Supabase (tanpa CLI)**  
Setiap function **standalone** (tidak pakai folder `_shared`). Di dashboard: **Edge Functions** → **Create a new function** → nama `raiho-login` → paste isi file `supabase/functions/raiho-login/index.ts`. Ulangi untuk `raiho-register`, `raiho-groups`, `raiho-notes`, `raiho-ai-config`. Set secret **RAIHO_JWT_SECRET** di **Project Settings** → **Edge Functions** → **Secrets**.

**Penting – nonaktifkan verifikasi JWT Supabase:**  
Raiho memakai JWT custom (bukan Supabase Auth). Jika verifikasi JWT diaktifkan, gateway Supabase akan menolak token kita dengan 401 "Not a JWT, invalid structure". Untuk **setiap** function (`raiho-login`, `raiho-register`, `raiho-groups`, `raiho-notes`, `raiho-ai-config`): buka function → **Settings** / **Configuration** → **Verify JWT** = **OFF** (atau centang **Skip JWT verification**). Simpan / deploy ulang.

**Opsi B – Pakai CLI**  
Perlu Supabase CLI dan project sudah **linked** (`supabase link --project-ref YOUR_REF`). Di repo ini sudah ada **`supabase/config.toml`** yang mengatur `verify_jwt = false` untuk semua function Raiho. Setelah link project, deploy seperti biasa:

```bash
cd C:\main\project-note
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy raiho-login
supabase functions deploy raiho-register
supabase functions deploy raiho-groups
supabase functions deploy raiho-notes
supabase functions deploy raiho-ai-config
```

CLI akan memakai pengaturan dari `config.toml`. Jika tidak pakai config, deploy dengan flag:  
`supabase functions deploy raiho-groups --no-verify-jwt` (dan seterusnya untuk tiap function).

### 8.3 Daftar function & cara pemakaian

Base URL: `https://<PROJECT_REF>.supabase.co/functions/v1`

| Function | Method | Body / Query | Header |
|----------|--------|--------------|--------|
| **raiho-login** | POST | `{ "email", "password" }` | - |
| **raiho-register** | POST | `{ "email", "password", "display_name?" }` | - |
| **raiho-groups** | GET | - | `Authorization: Bearer <token>` |
| **raiho-groups** | POST | `{ "name" }` | `Authorization: Bearer <token>` |
| **raiho-notes** | GET | `?group_id=<uuid>` | `Authorization: Bearer <token>` |
| **raiho-notes** | POST | `{ "group_id", "title?", "content?" }` | `Authorization: Bearer <token>` |
| **raiho-notes** | PATCH | `{ "id", "title?", "content?" }` | `Authorization: Bearer <token>` |
| **raiho-notes** | DELETE | `?id=<note_uuid>` | `Authorization: Bearer <token>` |
| **raiho-ai-config** | GET | - | `Authorization: Bearer <token>` |
| **raiho-ai-config** | POST | `{ "config": { "currentProvider", "providers": { "openai", "gemini", "claude" } } }` | `Authorization: Bearer <token>` |

**raiho-ai-config**: menyimpan konfigurasi AI (API key + model per provider) per user agar sinkron antar perangkat. GET mengembalikan `{ config }`; POST menyimpan config (upsert).

Response **raiho-login** / **raiho-register**: `{ "token", "user": { "id", "email", "username", "display_name", "avatar_url" } }`. Simpan `token` dan kirim di header `Authorization: Bearer <token>` untuk **raiho-groups** dan **raiho-notes**. Identifier utama: **email** (login & daftar pakai email).

### 8.4 Contoh panggilan dari aplikasi

Gunakan **SUPABASE_ANON_KEY** di header untuk login/register (opsional jika pakai `--no-verify-jwt`). Untuk **raiho-groups** dan **raiho-notes** wajib kirim **token** dari response login.

```js
const SUPABASE_URL = "https://xxxxx.supabase.co";
const ANON_KEY = "your-anon-key"; // dari Project Settings → API

// Login (email + password)
const resLogin = await fetch(`${SUPABASE_URL}/functions/v1/raiho-login`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${ANON_KEY}`,
  },
  body: JSON.stringify({ email: "user@example.com", password: "secret123" }),
});
const { token, user } = await resLogin.json();

// Daftar grup (pakai token dari login)
const resGroups = await fetch(`${SUPABASE_URL}/functions/v1/raiho-groups`, {
  method: "GET",
  headers: { Authorization: `Bearer ${token}` },
});
const { groups } = await resGroups.json();
```

---

## 9. Troubleshooting: 401 "Not a JWT, invalid structure" / token valid tapi tetap 401

Jika **token dari login sudah ada** (response berisi `token` dan `user`) tetapi panggilan ke **raiho-groups** atau **raiho-notes** tetap **401** dan di log muncul `"invalid": "Not a JWT, invalid structure"`, penyebabnya bukan token-nya salah, melainkan **gateway Supabase** yang memverifikasi JWT **sebelum** request sampai ke kode function. Gateway memakai **JWT Supabase Auth** (bukan `RAIHO_JWT_SECRET`), jadi token custom kita dianggap "invalid structure" dan ditolak.

**Perbaikan:**

1. **Deploy via CLI**  
   Pakai **`supabase/config.toml`** di repo ini (sudah berisi `verify_jwt = false` untuk semua function Raiho). **Redeploy** function yang 401:
   ```bash
   supabase functions deploy raiho-groups
   supabase functions deploy raiho-notes
   ```
   Setelah deploy, pengaturan dari config.toml dipakai dan gateway tidak lagi memverifikasi JWT.

2. **Deploy via Dashboard (paste kode)**  
   Dashboard **tidak** baca `config.toml`. Untuk **setiap** function (`raiho-login`, `raiho-register`, `raiho-groups`, `raiho-notes`):
   - Buka **Edge Functions** → pilih function (mis. **raiho-groups**).
   - Buka **Settings** / **Configuration** / **Details** (menu di samping atau bawah).
   - Cari opsi **Verify JWT** / **Enforce JWT verification** dan set ke **OFF** (atau centang **Skip JWT verification**).
   - Simpan. Jika ada tombol **Redeploy** / **Save**, klik agar pengaturan dipakai.

Setelah Verify JWT OFF, request dengan `Authorization: Bearer <token_dari_login>` akan sampai ke function dan divalidasi di kode dengan `RAIHO_JWT_SECRET`.

---

## 10. Opsional

- **Realtime**: Supabase Realtime bisa dipakai untuk subscribe perubahan di `raiho_notes` / `raiho_boards` (perlu enable Realtime di dashboard untuk tabel tersebut).
- **Custom domain & SSL**: Di Project Settings → General bisa atur custom domain jika diperlukan.

Setelah semua ini, aplikasi Raiho bisa memakai Supabase untuk grup online, berbagi grup, dan sinkronisasi antar perangkat; auth dan data dijalankan lewat Edge Functions dengan JWT custom.
