# Raiho — Tinjauan Produk (Product Overview)

Dokumen pendamping PRD yang menjelaskan **apa itu Raiho**, **fitur apa saja**, **gaya (style)** produk, dan konteks yang dipakai untuk pengembangan landing page serta aplikasi mobile. Gunakan sebagai acuan bersama untuk copywriting, desain, dan pengembangan.

---

## 1. Tentang Raiho

### 1.1 Apa itu Raiho?

**Raiho** adalah aplikasi catatan yang menggabungkan **notes**, **board (Kanban)**, dan **AI** dalam satu tempat. Pengguna bisa mengorganisir catatan dalam grup, menulis dengan rich text dan gambar, mengubah bagian note menjadi task di Board, serta memakai AI untuk memperbaiki atau mengenerate teks — dengan opsi menyimpan **hanya di perangkat (lokal)** atau **online** untuk berbagi dan sinkron antar perangkat.

### 1.2 Untuk siapa?

- **Individu** yang ingin satu aplikasi untuk mencatat, mengatur task, dan dibantu AI tanpa harus pakai banyak tool terpisah.
- **Tim kecil** (maks. 5 orang per grup) yang perlu berbagi grup note dan sinkron antar laptop & HP.
- Pengguna yang menghargai **opsi lokal** (tanpa wajib akun) dan **opsi online** (login, sync, berbagi).

### 1.3 Nilai inti (value proposition)

- **Satu tempat**: Notes + Board + AI terintegrasi; tidak perlu bolak-balik antar aplikasi.
- **Fleksibel**: Grup bisa lokal (hanya di perangkat) atau online (cloud, berbagi, sinkron).
- **AI yang “Raiho”**: Output AI mengikuti format aplikasi (bold/miring pakai tag HTML; daftar task dalam blok `[board]` yang bisa langsung dikirim ke Board dengan satu klik).
- **Kontrol**: Data lokal tersimpan di folder yang user pilih; data online di cloud dengan akun sendiri.

---

## 2. Fitur — Ringkasan

### 2.1 Grup & Catatan (Notes)

- **Grup**: Organisir note dalam grup (seperti folder). Buat, ubah nama, hapus dari sidebar. Bisa **lokal** (simpan di root folder) atau **online** (cloud, bisa dibagikan).
- **Notes**: Satu note = satu file (HTML). Buat, buka, edit, rename, hapus. Pencarian di dalam grup aktif; note terakhir dibuka otomatis dipilih saat ganti grup.
- **Template nama file**: Per grup bisa atur pola nama file note baru (mis. dengan tanggal atau nomor urut).
- **Flying note** (desktop): Buka note di jendela mengambang (always on top) untuk rapat atau Zoom; ketik dan simpan tanpa menutup meeting.

### 2.2 Editor & Format

- **Rich text**: Bold (B), Italic (I), Underline (U), highlight warna (kuning, hijau, pink, biru, oranye, abu).
- **Daftar**: Bullet list dan numbered list.
- **Gambar**: Paste (Ctrl+V); gambar disimpan di folder grup. Resize dengan toolbar − / +.
- **Workflow / diagram**: Blok gambar dengan bentuk Start, End, Gate, Task; simpan jadi gambar di dalam note.

### 2.3 Board (Kanban)

- **Kolom**: Backlog, In Progress, Review, Done — per grup.
- **Task**: Buat, edit, hapus; pindah antar kolom dengan drag & drop.
- **Dari note ke Board**: Tandai bagian note dengan blok `[board]` … `[/board]` (satu task per baris), lalu klik **→ Board**; baris itu jadi task di Backlog. Bisa beberapa blok `[board]` dalam satu note.

### 2.4 AI

- **Perbaiki**: Perbaiki ejaan, tata bahasa, dan gaya tulisan. Pilih teks atau seluruh note → klik Perbaiki → pilih preset (ejaan, ringkasan, dll.) atau instruksi custom.
- **Generate**: Generate konten dari prompt (ringkasan, todolist, ide judul, dll.). Preset **Todolist → Board** menghasilkan blok `[board]` siap pakai untuk tombol → Board.
- **Multi-provider**: OpenAI, Google Gemini, Anthropic Claude. User isi API key & pilih model per provider; konfigurasi bisa disimpan di cloud (untuk sinkron antar perangkat) jika login.

### 2.5 Online & Kolaborasi

- **Login/daftar**: Email + password; auth dikelola aplikasi (bukan Supabase Auth). Token disimpan untuk akses grup & note online.
- **Grup online**: Dibuat di cloud; bisa diundang anggota (maks. 5 orang per grup). Note & board sinkron antar perangkat untuk akun yang sama.
- **Profil**: Tampil di sidebar (desktop) / layar Profile (mobile); pengaturan AI dan logout.

### 2.6 Pengaturan

- **Preference**: Tema (terang/gelap), root folder (tempat simpan grup lokal).
- **AI**: Pilih provider, isi API key & model, uji koneksi; jika login, config bisa sync ke cloud.

---

## 3. Gaya Produk (Style)

### 3.1 Visual & UI

- **Tema**: Dukungan **light** dan **dark**; pilihan disimpan dan dipakai konsisten di seluruh app.
- **Tampilan**: Bersih, tidak ramai. Sidebar untuk grup & profil; panel daftar note; area editor utama dengan toolbar format dan aksi (Board, Perbaiki, Generate, Workflow).
- **Jendela (desktop)**: Frameless; kontrol minimize/maximize/close di header; drag dari area header. Memberi kesan aplikasi mandiri, bukan “browser tab”.
- **Konsistensi**: Warna, spacing, dan komponen (tombol, input, card) mengikuti satu set token (variabel CSS / design tokens) agar desktop, mobile, dan landing terasa satu keluarga.

### 3.2 Nada & Bahasa (Tone of Voice)

- **Bahasa**: Indonesia sebagai utama; jelas dan ramah.
- **Nada**: Profesional tapi tidak kaku; membantu tanpa berlebihan. Hindari jargon teknis di tempat yang tidak perlu; istilah khusus (mis. “Board”, “blok [board]”) dijelaskan singkat saat pertama kali relevan.
- **Feedback**: Pesan sukses dan error informatif (mis. toast); hindari kalimat teknis mentah untuk user umum. Contoh: “Teks berhasil diperbaiki”, “API key tidak valid. Periksa kembali atau uji koneksi.”

### 3.3 Pengalaman Pengguna (UX)

- **Empty state**: Saat belum ada note dipilih, tampil branding Raiho, panduan singkat, dan daftar “Baru dibuka” (recent notes) agar user punya titik mulai.
- **Navigasi**: Grup → Note → Editor; Board sebagai tab terpisah per grup. Dari pengaturan, klik grup di sidebar bisa langsung buka grup (tanpa harus “Kembali” dulu).
- **Konfirmasi**: Aksi destruktif (hapus note, logout) memakai konfirmasi (mis. “Yakin ingin keluar dari akun?”) agar tidak salah klik.
- **Aksesibilitas**: Kontras warna memadai; fokus keyboard; label yang jelas untuk kontrol (desktop dan nanti mobile).

---

## 4. Platform & Dokumen Terkait

| Platform | Peran | Dokumen acuan |
|----------|--------|----------------|
| **Desktop (Electron)** | Aplikasi utama saat ini: notes, board, AI, flying note, grup lokal & online. | `FEATURES.md`, `REQUIREMENTS-ONLINE.md`, `SUPABASE-SETUP.md` |
| **Mobile (React Native)** | Aplikasi native: login, grup online, notes, board, AI, profil. Terhubung ke backend yang sama (Supabase + Edge Functions). | `PRD-MOBILE-APP.md` |
| **Landing (Next.js)** | Halaman produk: perkenalan, fitur, copywriting, SEO, CTA download / PWA. | `PRD-LANDING-PAGE.md` |

- **Fitur teknis lengkap**: `FEATURES.md`
- **Backend & online**: `REQUIREMENTS-ONLINE.md`, `SUPABASE-SETUP.md`
- **Spesifikasi mobile & landing**: `PRD-MOBILE-APP.md`, `PRD-LANDING-PAGE.md`

---

## 5. Ringkasan Cepat

| Aspek | Isi |
|--------|-----|
| **Apa** | Aplikasi catatan dengan Notes + Board (Kanban) + AI; opsi lokal dan online. |
| **Fitur utama** | Grup & notes, rich text & gambar, Board dengan blok `[board]`, AI (Perbaiki & Generate), grup online & berbagi, flying note (desktop). |
| **Style** | Tema light/dark, UI bersih, frameless (desktop); bahasa Indonesia, nada ramah & jelas; empty state & konfirmasi untuk UX. |
| **Untuk siapa** | Individu dan tim kecil yang mau satu tempat untuk catatan, task, dan AI; opsi lokal tanpa akun atau online untuk sync & berbagi. |
| **Pembeda** | AI terintegrasi dengan format Raiho (blok [board], tag HTML); note ↔ board dalam satu klik; maks. 5 orang per grup online. |

Dokumen ini dipakai sebagai acuan bersama untuk memahami produk Raiho sebelum mengerjakan PRD mobile, landing page, atau fitur baru — agar pesan, fitur, dan gaya tetap selaras di semua platform.
