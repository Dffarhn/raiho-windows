# PRD — Raiho Mobile App (React Native)

Product Requirements Document untuk **aplikasi mobile Raiho** (React Native). Fokus: struktur layout, navigasi, dan cara menghubungkan ke backend yang sudah ada (Supabase + Edge Functions).

---

## 1. Tujuan & Scope

- **Platform**: Android & iOS (React Native, disarankan pakai **Expo** untuk build & update).
- **Backend**: Satu backend dengan desktop — **Supabase** (Project URL + Anon Key) dan **Edge Functions** (raiho-login, raiho-register, raiho-groups, raiho-notes, raiho-ai-config). Tidak ada backend terpisah untuk mobile.
- **Fitur inti**: Login/register, daftar grup (online), daftar note per grup, baca/edit note, Board (Kanban), AI (Perbaiki & Generate). Grup **lokal** (desktop-only) di mobile bisa tidak ditampilkan atau ditampilkan read-only dari cache terakhir.

---

## 2. Koneksi ke Backend (Cara Menghubungkan)

### 2.1 Konfigurasi

- **Base URL Edge Functions**:  
  `https://<PROJECT_REF>.supabase.co/functions/v1`
- **Header untuk auth**:  
  Login/register pakai **Anon Key** (atau tanpa auth header jika function `verify_jwt = false`). Setelah login, **semua request ke groups/notes/ai-config** wajib:  
  `Authorization: Bearer <token>`  
  dengan `token` dari response **raiho-login**.
- **Penyimpanan token**: Simpan token (dan optional: `user`) di **secure storage** (mis. `expo-secure-store` / `react-native-sensitive-info`). Jangan hanya di AsyncStorage biasa untuk production.

### 2.2 Urutan Panggilan API

| Urutan | Endpoint | Kapan |
|--------|----------|--------|
| 1 | `POST raiho-register` atau `POST raiho-login` | Daftar / masuk (email + password). |
| 2 | Simpan `token` + `user` dari response. | Setelah login/register sukses. |
| 3 | `GET raiho-groups` + header `Authorization: Bearer <token>` | Setelah app buka / setelah login. Menampilkan daftar grup **online** (grup lokal desktop tidak ada di sini). |
| 4 | `GET raiho-notes?group_id=<uuid>` + token | Saat user pilih satu grup; isi daftar note. |
| 5 | `POST raiho-notes` / `PATCH raiho-notes` / `DELETE raiho-notes` + token | Buat, update, hapus note. |
| 6 | `GET raiho-ai-config` + token | Setelah login; untuk sync konfigurasi AI (provider, API key, model). |
| 7 | `POST raiho-ai-config` + token | Saat user ubah pengaturan AI di mobile. |

### 2.3 Format Request/Response (Ringkas)

- **Login**: `POST` body `{ "email", "password" }` → response `{ "token", "user": { "id", "email", "username", "display_name", "avatar_url" } }`.
- **Register**: `POST` body `{ "email", "password", "display_name?" }` → response sama seperti login.
- **Groups**: `GET` → `{ "groups": [...] }`. `POST` body `{ "name" }` → buat grup baru.
- **Notes**: `GET ?group_id=<uuid>` → daftar note. `POST` body `{ "group_id", "title?", "content?" }`. `PATCH` body `{ "id", "title?", "content?" }`. `DELETE ?id=<note_uuid>`.
- **AI Config**: `GET` → `{ "config": { ... } }`. `POST` body `{ "config": { "currentProvider", "providers": { "openai", "gemini", "claude" } } }`.

Detail lengkap: **`SUPABASE-SETUP.md`** §8.3 dan **`REQUIREMENTS-ONLINE.md`**.

### 2.4 Error & Offline

- **401**: Token kadaluarsa atau invalid → arahkan ke layar login, hapus token.
- **Network error**: Tampilkan pesan jelas; simpan draft di lokal (opsional untuk MVP) dan retry saat online.
- **Offline**: Untuk MVP bisa tampilkan data terakhir yang di-cache; tulis (create/update note) antre dan kirim saat online (opsional).

---

## 3. Struktur Aplikasi (Layout & Navigasi)

### 3.1 Arsitektur Layar (High-Level)

```
┌─────────────────────────────────────────────────────────────┐
│  SPLASH / CHECK AUTH                                        │
│  → punya token? → Home (Tab/Stack)   else → Auth (Login)   │
└─────────────────────────────────────────────────────────────┘
         │                                    │
         ▼                                    ▼
┌─────────────────────┐            ┌─────────────────────────┐
│  AUTH FLOW          │            │  MAIN APP               │
│  - Login            │            │  - Bottom Tab / Drawer  │
│  - Register         │            │    · Grup & Notes       │
│  (single stack)      │            │    · Board (per grup)   │
└─────────────────────┘            │    · Profile / Settings │
                                   └─────────────────────────┘
```

### 3.2 Alur Navigasi (Disarankan)

- **Root**: Cek token → **Auth Stack** (Login/Register) atau **Main Stack**.
- **Main**: **Bottom Tabs** atau **Drawer**:
  - **Tab/Drawer 1 — Grup & Notes**  
    Daftar grup (online) → tap grup → daftar note → tap note → **Editor note** (full-screen atau stack).
  - **Tab/Drawer 2 — Board**  
    Pilih grup (atau pakai grup terakhir) → tampilan Kanban (Backlog, In Progress, Review, Done); drag task antar kolom.
  - **Tab/Drawer 3 — Profile / Pengaturan**  
    Profil user (nama, email), pengaturan AI (provider, API key, model), logout.
- **Editor note**: Satu layar penuh dengan toolbar (simpan, Perbaiki AI, Generate AI, dll.); keyboard handling (avoid overlap, toolbar di atas keyboard).
- **Modal / Stack**: Login, Register, buat grup baru, buat note baru, dialog AI (Perbaiki/Generate dengan preset).

### 3.3 Layout Per Layar (Struktur Umum)

| Layar | Komponen atas | Isi utama | Aksi bawah / floating |
|-------|----------------|-----------|-------------------------|
| **Login / Register** | Logo Raiho, judul | Form (email, password, tombol Masuk/Daftar) | Link ganti ke Register/Login |
| **Daftar Grup** | App bar (judul "Grup", tombol buat grup) | Daftar grup (list/card); badge "Online" | - |
| **Daftar Note** | App bar (nama grup, back ke Grup) | Daftar note (list); search opsional | FAB: buat note |
| **Editor Note** | App bar (judul note, simpan, menu) | Rich-text editor (atau Markdown + preview) | Toolbar: Bold, Italic, Perbaiki, Generate, → Board |
| **Board** | App bar (nama grup, back) | 4 kolom horizontal scroll (Backlog, In Progress, Review, Done); kartu task; drag & drop | FAB: buat task |
| **Profile** | App bar ("Profil" / "Pengaturan") | Card profil; section AI (provider, API key, model); tombol Uji koneksi | Tombol Keluar |

### 3.4 Komponen UI yang Dipakai di Banyak Layar

- **App bar**: Judul + back (jika ada stack) + aksi (simpan, menu).
- **List grup / note**: Item bisa swipe (edit/delete) atau long-press menu; badge "Online" pada grup.
- **Editor**: Pilih salah satu: **Rich text** (package yang support mobile) atau **Markdown** + preview. Konten disimpan sebagai HTML (sesuai desktop) atau dikonversi ke/dari Markdown di client (perlu aturan konsisten dengan desktop).
- **Blok [board]**: Parser yang sama seperti desktop — blok `[board]` … `[/board]`, satu task per baris; tombol "→ Board" mengirim task ke Board (create tasks di kolom Backlog).
- **Dialog AI**: Bottom sheet atau modal: pilih preset (Perbaiki ejaan, Ringkasan, Todolist → Board, dll.) atau instruksi custom; kirim ke backend (desktop panggil Electron IPC; mobile panggil backend sendiri atau proxy ke Edge Function jika nanti ada endpoint AI di server).

---

## 4. Data & State

- **Auth state**: Token + user object (dari login/register); simpan di secure storage; baca saat app cold start.
- **Daftar grup**: Fetch dari `GET raiho-groups`; cache di memory (atau state management). Refresh on focus / pull-to-refresh.
- **Daftar note**: Fetch dari `GET raiho-notes?group_id=...`; cache per grup; refresh on focus / pull-to-refresh.
- **Konten note**: Simpan di state saat edit; **PATCH raiho-notes** saat simpan (atau auto-save debounced).
- **Board**: Data task dari `raiho_boards` (lihat skema di `REQUIREMENTS-ONLINE.md` / `raiho_schema.sql`). Jika Edge Function untuk board belum ada, bisa ditambah (GET/PATCH board per grup) atau pakai struktur yang sama dengan desktop.
- **AI config**: **GET raiho-ai-config** setelah login; tampilkan di Profile; **POST raiho-ai-config** saat user ubah. Untuk panggilan AI (Perbaiki/Generate), mobile bisa: (a) panggil API AI langsung dari app (pakai API key dari config), atau (b) lewat backend proxy jika nanti ada.

---

## 5. Konsistensi dengan Desktop

- **Format konten note**: Desktop pakai HTML. Mobile sebaiknya pakai HTML yang sama saat simpan ke Supabase agar sinkron; editor mobile bisa WYSIWYG atau Markdown yang dikonversi ke HTML sebelum PATCH.
- **Blok [board]**: Aturan sama — baris pertama `[board]`, satu task per baris, baris terakhir `[/board]`; tanpa numbering di dalam blok.
- **Aturan AI**: Jika AI di mobile mengirim ke provider (OpenAI/Gemini/Claude), gunakan aturan format Raiho yang sama: bold `<strong>`, miring `<em>`, daftar task dalam format `[board]` … `[/board]` (lihat `FEATURES.md` dan kode desktop).

---

## 6. Non-Functional

- **Keamanan**: Token hanya di secure storage; jangan log token; HTTPS saja.
- **Performa**: Virtual list untuk daftar grup/note panjang; lazy load gambar di note jika ada.
- **Aksesibilitas**: Label untuk form, kontras warna, dukungan font scaling (opsional untuk MVP).

---

## 7. Referensi Dokumen

| Dokumen | Isi |
|---------|-----|
| **SUPABASE-SETUP.md** | Setup project, Edge Functions, daftar API (login, register, groups, notes, ai-config), Verify JWT OFF. |
| **REQUIREMENTS-ONLINE.md** | Alur user, skema DB, RLS, konsep grup online vs lokal. |
| **FEATURES.md** | Fitur aplikasi Raiho (notes, board, AI, pengaturan). |
| **supabase/raiho_schema.sql** | Definisi tabel dan RLS. |

---

## 8. Ringkasan

- **Backend**: Supabase URL + Anon Key; semua auth & data lewat **Edge Functions** dengan **token JWT** dari **raiho-login**.
- **Struktur**: Auth flow (Login/Register) → Main (Grup → Notes → Editor, Board, Profile); navigasi tab/drawer + stack per section.
- **Layout**: App bar + daftar/editor/board + FAB/toolbar sesuai konteks; editor dan Board mengikuti pola desktop (blok [board], format AI).
- **Data**: Token di secure storage; grup & note dari API; konten note sinkron dengan desktop (HTML); AI config dari raiho-ai-config.

Dengan ini, tim development punya peta jelas untuk membangun Raiho mobile (React Native) dan menghubungkannya ke backend yang sudah ada.
