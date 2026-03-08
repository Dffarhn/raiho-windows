# PRD — Raiho Landing Page (Next.js)

Product Requirements Document untuk **landing page Raiho** (Next.js). Fokus: copywriting, SEO, struktur halaman, dan elemen pendukung konversi.

---

## 1. Tujuan

- **Utama**: Memperkenalkan Raiho, menjelaskan nilai (notes + board + AI + kolaborasi), dan mengarahkan pengunjung ke **download aplikasi** (desktop dan/atau mobile) atau **coba PWA** / daftar.
- **Branding**: Satu suara dan tampilan yang selaras dengan aplikasi Raiho (nama, logo, nilai produk).
- **SEO**: Halaman dapat diindeks dengan baik; kata kunci relevan (aplikasi catatan, notes, kanban, AI writing, kolaborasi tim, dll.) hadir di konten, meta, dan struktur.

---

## 2. Audiens & Pesan Inti

- **Siapa**: Individu dan tim kecil yang butuh catatan terorganisir, task/board, dan bantuan AI untuk menulis; mau opsi lokal dan online.
- **Pesan inti (value proposition)**: Raiho = aplikasi catatan yang menggabungkan **notes**, **board (Kanban)**, dan **AI** dalam satu tempat; bisa dipakai **hanya di perangkat** atau **online** untuk berbagi dengan tim (maks. 5 orang).
- **Pembeda**: Format khusus (blok [board], AI yang output siap pakai untuk Board), sinkron antar perangkat untuk grup online, tanpa wajib pakai akun untuk mode lokal.

---

## 3. Struktur Halaman (Sections)

Urutan section disarankan dari atas ke bawah:

| Section | Tujuan | Konten singkat |
|--------|--------|-----------------|
| **Hero** | Tarik perhatian, jelas dalam 5 detik | Headline + subheadline + CTA utama (Download / Coba sekarang). Opsional: ilustrasi atau screenshot app. |
| **Problem / Benefit** | Jelaskan masalah yang dipecahkan | 2–3 kalimat: catatan berantakan, task terpisah dari note, butuh bantuan AI yang terintegrasi. Raiho menyatukan semuanya. |
| **Fitur (Features)** | Detail nilai produk | Kartu atau list: Notes & grup, Board (Kanban), AI (Perbaiki & Generate), Grup online & berbagi, Flying note (desktop). Masing-masing 1 judul + 1–2 kalimat. |
| **Cara pakai / How it works** | Kurangi rasa bingung | 3 langkah: (1) Download / buka, (2) Buat grup & note (lokal atau online), (3) Pakai Board & AI. Opsional: screenshot atau diagram singkat. |
| **Download / CTA** | Konversi | Tombol jelas: Download untuk Windows, Link ke App Store / Play Store (jika sudah ada), atau “Buka Raiho Web” (PWA). Sekunder: link docs / bantuan. |
| **Footer** | Trust & navigasi | Link: Tentang, Privasi, Kontak (opsional); tahun & nama produk; medsos jika ada. |

---

## 4. Copywriting

### 4.1 Prinsip

- **Bahasa**: Indonesia (utama); bisa sediakan toggle EN jika target internasional.
- **Nada**: Ramah, jelas, tidak berlebihan. Hindari jargon teknis berlebihan di above-the-fold.
- **CTA**: Satu kata kerja jelas per tombol (Unduh, Coba gratis, Daftar, Buka aplikasi).
- **Panjang**: Hero singkat (1 headline + 1 subheadline); section fitur 1–2 kalimat per fitur; paragraf tidak lebih dari 3–4 baris.

### 4.2 Contoh Blok Copy (Bisa Disesuaikan)

- **Headline (Hero)**:  
  "Catatan, Board, dan AI dalam Satu Aplikasi"
- **Subheadline**:  
  "Raiho membantu kamu mencatat, mengatur task di Kanban, dan memoles tulisan dengan AI — lokal di perangkat atau online untuk tim."
- **Problem/Benefit**:  
  "Catatan di banyak tempat, task terpisah dari note, dan mau AI yang langsung terhubung ke workflow? Raiho menggabungkan semuanya: satu aplikasi untuk notes, board, dan AI yang siap dipakai untuk perbaikan teks dan daftar task."
- **Fitur (contoh per item)**:
  - **Notes & Grup**: "Organisir catatan dalam grup. Satu note satu file; rich text, gambar, dan template nama file per grup."
  - **Board (Kanban)**: "Backlog, In Progress, Review, Done. Tandai bagian note dengan [board] lalu satu klik kirim ke Board."
  - **AI**: "Perbaiki ejaan dan gaya, atau generate ringkasan dan todolist. Output siap untuk editor dan Board Raiho."
  - **Online & Berbagi**: "Grup online bisa dibagikan ke tim (maks. 5 orang); sinkron antar perangkat dengan akun yang sama."
- **CTA utama**:  
  "Unduh Raiho untuk Windows" / "Coba Raiho" / "Buka di Browser (PWA)".

### 4.3 Trust & Objektifitas

- Hindari klaim berlebihan (“terbaik”, “nomor satu”) tanpa data.
- Fokus ke manfaat konkret: satu tempat untuk note + board + AI, opsi lokal & online, sinkron untuk tim kecil.

---

## 5. SEO

### 5.1 Meta & Document

- **Title**: Mengandung nama produk + value singkat, mis. `Raiho — Aplikasi Catatan dengan Board & AI`.
- **Meta description**: 1 kalimat (≈150–160 karakter) yang merangkum Raiho + CTA (Unduh / Coba). Boleh sisipkan kata kunci alami.
- **Canonical URL**: Satu URL kanonik untuk halaman utama (hindari duplikat).
- **Open Graph / Twitter Card**: `og:title`, `og:description`, `og:image` (logo atau screenshot Raiho), `og:url`. Sama untuk Twitter jika dipakai.

### 5.2 Konten & Kata Kunci

- **Kata kunci alami** (bisa dipakai di headline, subhead, body, alt text): aplikasi catatan, notes app, kanban, board, AI writing, perbaiki tulisan, kolaborasi catatan, sinkron note, flying note, todolist dari AI.
- **Struktur**: Satu `h1` per halaman (judul utama); `h2` untuk section (Fitur, Cara pakai, Download); paragraf pendek; list untuk fitur.
- **Alt text**: Semua gambar (logo, screenshot) punya teks alternatif deskriptif (mis. "Raiho - editor catatan dengan toolbar Board dan AI").

### 5.3 Teknis (Next.js)

- **SSR/SSG**: Gunakan Server Components atau `getStaticProps` (Pages Router) agar konten utama ter-render di server untuk indeks dan kecepatan.
- **Sitemap**: `sitemap.xml` dengan URL utama (dan nanti blog/docs jika ada).
- **Structured data**: Opsi: `WebApplication` (nama, deskripsi, URL download, kategori) untuk rich result di mesin pencari.

---

## 6. Desain & UX Landing

- **Konsisten dengan app**: Warna, tipografi, dan logo mengacu ke Raiho desktop/mobile (brand identity).
- **Mobile-first**: Landing responsive; CTA dan teks terbaca baik di layar kecil.
- **CTA terlihat**: Satu CTA utama (warna kontras); CTA sekunder (outline atau teks) untuk opsi lain (Docs, PWA).
- **Loading & aksesibilitas**: Gambar dioptimalkan; kontras teks memadai; focus state untuk keyboard.

---

## 7. Halaman Tambahan (Opsional)

- **Tentang**: Satu paragraf tentang Raiho dan tujuan produk; link dari footer.
- **Privasi / Kebijakan privasi**: Ringkas bagaimana data (akun, note, grup) diproses; wajib jika ada login dan data pribadi.
- **Kontak**: Email atau form sederhana; link dari footer.
- **Blog / Changelog**: Bisa fase berikutnya untuk SEO panjang dan update fitur.

---

## 8. Metrik & Tujuan

- **Konversi**: Klik “Download” / “Coba” / “Buka PWA” sebagai tujuan utama; bisa pakai UTM (utm_source, utm_medium, utm_campaign) untuk tracking.
- **SEO**: Posisi untuk kata kunci target (mis. “aplikasi catatan dengan board”, “notes app AI Indonesia”); indeks halaman tanpa error.
- **Performa**: LCP, FID, CLS baik (Core Web Vitals); gambar dan font dioptimalkan.

---

## 9. Ringkasan

- **Tujuan**: Perkenalan produk, nilai (notes + board + AI + kolaborasi), dan konversi ke download / PWA.
- **Copy**: Headline + subhead + benefit + fitur singkat + CTA jelas; bahasa Indonesia; nada ramah dan jelas.
- **SEO**: Meta title/description, OG/Twitter, satu H1, H2 per section, alt text, SSR/SSG, sitemap; kata kunci alami.
- **Struktur**: Hero → Problem/Benefit → Fitur → Cara pakai → Download/CTA → Footer; optional: Tentang, Privasi, Kontak.

Dokumen ini bisa dipakai sebagai acuan copywriting, struktur, dan SEO saat membangun landing page Raiho dengan Next.js.
