# Raiho — Kemampuan Aplikasi

Dokumen ini merangkum apa saja yang bisa dilakukan oleh aplikasi catatan **Raiho**.

---

## 1. Grup & Notes

- **Grup** — Mengorganisir catatan dalam grup (folder). Buat, ubah nama, dan hapus grup dari sidebar.
- **Notes** — Buat note baru per grup, buka, edit, rename, dan delete. Satu note = satu file (format disimpan sebagai HTML).
- **Pencarian** — Cari note di dalam grup aktif lewat kolom search "Cari note di group ini...".
- **Note terakhir** — Saat ganti grup, note yang terakhir dibuka otomatis dipilih dan ditampilkan.
- **Template nama file** — Per grup bisa atur pola nama file untuk note baru (mis. dengan tanggal, nomor urit) lewat menu titik tiga grup → "Setting nama file".
- **Menu konteks** — Setiap grup dan note punya menu titik tiga (⋮) untuk Rename / Delete (dan di grup: Setting nama file). Dropdown modal tampil di atas elemen lain agar tidak tertutup.
- **Flying note** — Tombol **Terbangkan** di toolbar editor membuka note saat ini di jendela mengambang (always on top). Berguna untuk rapat atau Zoom: jendela kecil tetap di atas, bisa diketik dan disimpan (Ctrl+S atau tombol Simpan) tanpa menutup meeting.

---

## 2. Editor & Format Teks

- **Rich text** — Bold (B), Italic (I), Underline (U).
- **Highlight** — Pilih teks, klik H, pilih warna (kuning, hijau, pink, biru, oranye, abu-abu).
- **Daftar** — Bullet list (•) dan numbered list (1.).
- **Toolbar** — Toolbar format punya gaya modern: tombol format (B I U H, list) dan tombol aksi (Board, Perbaiki, Generate, Workflow) dengan hover dan state aktif yang jelas.

---

## 3. Gambar di Notes

- **Paste gambar** — Ctrl+V (atau Paste) untuk menempel gambar ke dalam note. Gambar disimpan di folder `images` dalam grup.
- **Resize gambar** — Klik gambar lalu gunakan toolbar − / + untuk perkecil atau perbesar.

---

## 4. Board (Kanban)

- **Tampilan Board** — Di panel Notes ada tab **Notes** dan **Board**. Board menampilkan kanban per grup: Backlog, In Progress, Review, Done.
- **Task** — Buat, edit, dan hapus task. Pindahkan task antar kolom dengan drag & drop.
- **Convert note → board** — Di note, tandai bagian yang mau jadi task dengan blok:
  ```
  [board]
  Task pertama
  Task kedua
  [/board]
  ```
  Lalu klik tombol **→ Board** di toolbar. Hanya baris di dalam blok yang jadi task di Backlog; teks di luar blok tidak berubah. Bisa ada beberapa blok `[board]` dalam satu note.

---

## 5. Workflow / Diagram

- **Diagram alur** — Tombol **Workflow** di toolbar menyisipkan blok gambar. Di dalam blok bisa tambah bentuk: **Start**, **End**, **Gate**, **Task**. Setelah selesai, simpan jadi gambar dan tertanam di note.

---

## 6. AI

- **Perbaiki** — Perbaiki dan perbagus tulisan di note (ejaan, tata bahasa, gaya). Pilih teks atau isi note, lalu klik **Perbaiki**.
- **Generate** — Generate konten dari prompt (mis. "Buatkan todolist hari ini"). Hasil ditulis ke note.
- **Multi-provider** — Di **Pengaturan → AI** bisa pilih provider: **OpenAI**, **Google Gemini**, **Anthropic Claude**. Setiap provider punya API Key dan Model sendiri; data per provider disimpan terpisah.
- **Provider aktif** — Satu provider dipilih sebagai aktif; fitur Perbaiki dan Generate memakai provider tersebut.

---

## 7. Pengaturan

- **Akses** — Klik **Pengaturan** di sidebar (atau link di empty state). Halaman pengaturan punya submenu: **Preference** dan **AI**.
- **Preference**
  - **Tema** — Terang (light) atau Gelap (dark).
  - **Root folder** — Folder tempat semua grup dan notes disimpan. Bisa diubah; setelah pilih folder baru, daftar grup diperbarui.
- **AI**
  - Pilih provider (OpenAI, Gemini, Claude).
  - Isi API Key dan Model per provider. Provider yang dipilih sebagai aktif dipakai untuk Perbaiki/Generate.
- **Navigasi** — Dari pengaturan, klik salah satu grup di sidebar untuk langsung tutup pengaturan dan buka grup tersebut (tanpa perlu klik "Kembali" dulu).

---

## 8. Pengalaman Pengguna (UX)

- **Jendela frameless** — Tidak ada title bar bawaan OS. Tombol Minimize, Maximize, dan Close ada di header editor; drag window dari area header (sidebar, panel notes, atau editor).
- **Empty state** — Saat tidak ada note dipilih: tampil branding Raiho, panduan singkat, dan daftar **Baru dibuka** (recent notes) dengan grup dan nama note.
- **Recent notes** — Daftar "Baru dibuka" mencatat note yang baru dibuka; klik salah satu untuk langsung buka.
- **Sidebar** — Bisa disembunyikan/ditampilkan dengan tombol di header sidebar. Tombol "New Group" dan "Pengaturan" di footer sidebar dengan ikon dan spacing yang rapi.

---

## 9. Buka File dari Sistem (Open With)

- Aplikasi bisa didaftarkan sebagai opsi **Buka dengan** untuk file teks/code. Format yang didukung antara lain: `.js`, `.html`, `.css`, `.json`, `.md`, `.txt`, `.py`, `.ts`, dan banyak ekstensi pemrograman lainnya (lihat `fileAssociations` di `package.json`).
- Saat dibuka lewat "Open with", konten file ditampilkan di editor (read-only atau disimpan ke note sesuai implementasi).

---

## 10. Grup Example (Saat Pertama Pilih Root)

- Saat user **pertama kali memilih root folder**, jika belum ada grup **Example**, aplikasi membuat grup Example dan mengisi contoh:
  - **Selamat-datang.md** — Memperkenalkan fitur: Board, Gambar, Highlight, Workflow, AI; dilengkapi logo Raiho (jika `assets/Logo.png` ada).
  - **Contoh-Board.md** — Contoh blok `[board]` dengan dua task; user bisa coba tombol "→ Board".
  - **Board** — Satu task contoh di kolom Backlog.
- Jika folder Example sudah ada, tidak ada yang ditimpa.

---

## 11. Teknologi & Penyimpanan

- **Electron** — Aplikasi desktop (Windows); jendela frameless, kontrol jendela kustom.
- **Penyimpanan** — Semua data (grup, notes, gambar, board) disimpan di **root folder** yang dipilih user. Konfigurasi (root path, tema, setelan AI, template nama file per grup) disimpan di config aplikasi (userData).
- **Theme** — Pilihan tema (light/dark) disimpan dan dipakai di sesi berikutnya.

---

## Ringkasan Singkat

| Area        | Kemampuan |
|------------|-----------|
| **Notes**  | Buat, edit, rename, delete; rich text (B/I/U/H, list); paste & resize gambar; blok workflow; convert bagian ke board lewat `[board]`. |
| **Board**  | Kanban per grup (Backlog, In Progress, Review, Done); drag & drop task; task dari note via "→ Board". |
| **AI**     | Perbaiki tulisan, Generate konten; multi-provider (OpenAI, Gemini, Claude) dengan API key per provider. |
| **Settings** | Preference (tema, root folder); AI (provider, API key, model). |
| **UX**     | Empty state + recent notes; frameless window; sidebar collapse; grup Example saat root pertama dipilih. |
