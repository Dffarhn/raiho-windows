# Raiho — Requirement Pengembangan Berikutnya

Dokumen ini merangkum requirement untuk fase pengembangan selanjutnya. Gunakan sebagai referensi saat implementasi.

---

## 1. Resize Gambar (Image Resize)

- **Fitur:** Gambar di notes bisa di-**resize** (perkecil / perbesar).
- **Scope:** Image yang ditampilkan dalam konten notes harus bisa di-resize oleh user (drag handle, atau kontrol zoom in/out).
- **Catatan:** Pastikan UX jelas (mis. corner handle, atau toolbar saat image di-select).

---

## 2. Konversi Task → Board

- **Pertanyaan:** Apakah bisa dari **task** langsung **convert ke board** agar lebih mudah?
- **Maksud:** Alur dari daftar task (mis. di notes atau todo) bisa diubah jadi tampilan board (Kanban) dalam satu aksi, tanpa copy-paste manual.
- **Implementasi:** Sediakan opsi "Convert to Board" / "Buka di Board" dari konteks task; data task masuk ke board (mis. kolom "To Do" atau sesuai konfigurasi).

---

## 3. Bug: Menu Titik Tiga (Rename/Delete) Tertutup di Notes Bawah

- **Masalah:** Ketika **banyak notes**, notes yang paling bawah — menu **titik tiga** (rename, delete) **tertutup** (tidak terlihat).
- **Saat ini:** User harus scroll dulu baru bisa akses opsi rename/delete.
- **Perbaikan:** Pastikan area list notes bisa scroll dengan benar dan menu konteks (titik tiga) selalu bisa di-scroll ke view dan di-click; atau ubah penempatan menu (mis. selalu visible, atau popover yang tidak terpotong viewport).

---

## 4. Icon Aplikasi: .ico untuk Windows

- **Masalah:** Icon di **dalam app** sudah berubah, tapi icon di **Windows** (shortcut, taskbar, file .exe) **masih sama** (default).
- **Target:** Pakai format **.ico** agar Windows menampilkan icon dengan benar.

**Lokasi file .ico:**

- Letakkan file `.ico` di folder **`assets/`** (satu tingkat dengan `Logo.png`).
- Contoh: **`assets/icon.ico`** (atau `assets/Logo.ico`).
- Di **`package.json`**, pada konfigurasi `build` → `win`:
  - Set **`"icon": "assets/icon.ico"`** (ganti dari `assets/Logo.png` untuk build Windows).
- Setelah itu, jalankan lagi **build** (mis. `npm run build`). Icon di shortcut/explorer/taskbar akan mengikuti file .ico tersebut.
- **Tip:** Buat .ico yang berisi beberapa ukuran (16, 32, 48, 256) agar tampil bagus di semua konteks Windows.

---

## 5. Integrasi AI di Notes

- **Tujuan:** Tambah **AI di notes** dengan kegunaan sebagai berikut.

### 5.1 Perbaikan Tulisan

- Memperbaiki / memperbagus **tulisan** yang ada di sebuah notes (grammar, gaya, struktur).

### 5.2 Generate Konten dari Permintaan User

- Contoh: *"Buatkan saya todolist hari ini yang produktif"* → AI generate konten dan isi ke notes.
- Contoh: *"Hari ini saya punya task apa saja, tolong write down dalam satu notes ini"* → AI mengumpulkan/meringkas task dan menuliskan ke satu notes.

### 5.3 Konversi Task → Board dari AI

- Opsi dari konteks AI: mis. *"Dari task ini convert ke board sekarang agar saya bisa mulai eksekusi"* → task yang dibahas/generate bisa langsung di-convert ke board.

### 5.4 Pengaturan Model & API Key (per user)

- **Setting AI:** Bisa memilih **model** (OpenAI, Gemini, dll.) dan masing-masing user memakai **API key sendiri**.
- **Penyimpanan:** API key disimpan aman (local, per user); tidak di-share ke server kecuali ada arsitektur khusus.
- **Scope:** Semua fitur AI di atas memakai konfigurasi model & key ini.

---

## 6. Setting Nama File Generated per Grup (Catatan Rapat)

- **Konteks:** Catatan rapat di suatu **grup**.
- **Kebutuhan:** Bisa **setting** (per grup) untuk **nama file generated** berikutnya — **apa** dan **bagaimana** formatnya (mis. prefix, tanggal, nomor urut).
- **Default:** Kalau tidak di-set, pakai perilaku **seperti sekarang** (nama default).
- **Scope:** Setting per grup, mandiri satu per satu.

---

## 7. UX: Ganti Grup & State Kosong

### 7.1 Saat Ganti Grup — Pilih & Tampilkan Notes Terakhir

- **Saat ini:** Setelah ganti grup, user masih harus **memilih notes** dulu.
- **Harapan:** Saat **ganti grup**, langsung **pilih dan tampilkan notes terakhir** yang pernah dibuka di grup itu (last opened note).
- **Alasan:** Agar user yang ingin cepat tidak bingung dan langsung bisa lanjut baca/tulis.

### 7.2 State Ketika Tidak Ada Notes Terpilih

- **Saat ini:** Ketika **tidak ada notes yang dipilih**, area **isi notes** masih **terlihat seperti bisa ditulis** (placeholder kosong yang membingungkan).
- **Harapan:** State "tidak ada notes dipilih" harus **jelas**: mis. tampilkan pesan "Pilih atau buat notes" / "No note selected", jangan tampilkan editor kosong yang terlihat seperti halaman notes aktif.

---

## 8. Aplikasi sebagai Opsi Buka File (Code / Text)

- **Kebutuhan:** Raiho bisa jadi **salah satu opsi** untuk **membuka file** (mis. dari Explorer "Open with").
- **Tipe file yang di-handle:** **Text/code** — mis. **js, html, css, txt, json** (bukan Word, Excel, PPT).
- **Pertanyaan implementasi:** Bagaimana aplikasi **menghandle** file yang dibuka (baca-only, open in new note, attach ke notes, dll.)?
- **Catatan:** Fokus handling **plain text**; encoding dan line ending perlu di-handle dengan benar.

---

## 9. Gambar Workflow Sederhana (Corat-coret)

- **Kebutuhan:** User bisa **gambar workflow sederhana** untuk **corat-coret** (sketsa, diagram alur).
- **Scope:** Fitur drawing/sketch sederhana di dalam notes (mis. canvas, shapes, garis, teks label).
- **Tujuan:** Mendukung perencanaan visual tanpa keluar ke aplikasi lain.

---

## 10. Optimisasi: Ukuran Aplikasi & Modularitas Folder

- **Ukuran aplikasi:** Optimasi dari segi **handling besar aplikasi** — bundle size, lazy loading, resource (gambar, font), dan dependency yang tidak membengkak.
- **Struktur project:** Optimasi **modularitas folder** — struktur folder yang jelas (feature-based atau layer-based), pemisahan concern, agar maintainability dan scaling ke depan lebih baik.

---

## Ringkasan Prioritas (Saran)

| # | Item                          | Prioritas | Kategori    |
|---|-------------------------------|-----------|-------------|
| 3 | Menu titik tiga tertutup      | High      | Bug fix     |
| 7 | Ganti grup + state kosong     | High      | UX          |
| 4 | Icon .ico Windows             | Medium    | Config/Asset|
| 1 | Image resize                  | Medium    | Feature     |
| 2 | Task → Board                   | Medium    | Feature     |
| 6 | Setting nama file per grup    | Medium    | Feature     |
| 5 | AI di notes                   | High      | Feature     |
| 8 | Buka file (code/text)         | Medium    | Feature     |
| 9 | Workflow drawing              | Medium    | Feature     |
| 10| Optimisasi size & modular     | Ongoing   | Tech debt   |

---

*Terakhir diperbarui: Maret 2025 — untuk pengembangan Raiho (Notes & Kanban).*
