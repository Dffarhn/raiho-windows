# virtual-desktop-win

Addon native Node/Electron untuk Windows yang memindahkan jendela ke **virtual desktop yang sedang aktif** menggunakan COM `IVirtualDesktopManager`.

## Kenapa?

Saat Raiho dipanggil (shortcut, klik icon, atau Flying Note dibuka) dari virtual desktop lain, tanpa addon ini Windows akan mengalihkan user ke desktop tempat jendela berada. Dengan addon ini, jendela dipindah dulu ke desktop yang aktif, lalu ditampilkan—jadi jendela muncul di desktop tempat Anda memanggil.

## Persyaratan

- **Windows 10** atau lebih baru
- Untuk **build dari sumber**: Visual Studio Build Tools atau Windows SDK (diperlukan oleh `node-gyp`)

## Build

Addon di-build otomatis saat `npm install` di root project (hanya di Windows). Jika build gagal (misalnya belum ada build tools), Raiho tetap jalan; fitur “muncul di desktop aktif” hanya tidak aktif.

Build manual (dari folder project-note):

```bash
cd native/virtual-desktop-win
node-gyp configure build
```

Untuk Electron, setelah itu jalankan dari root project:

```bash
npx electron-rebuild -f -w virtual-desktop-win
```

## API

- `moveWindowToCurrentDesktop(handle)`  
  `handle`: `Buffer` dari `BrowserWindow.getNativeWindowHandle()` atau nilai HWND (number).  
  Mengembalikan `true` jika jendela berhasil dipindah ke desktop aktif, `false` jika gagal.
