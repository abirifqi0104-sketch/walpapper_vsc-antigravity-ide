# ASCII Wallpapers untuk Antigravity IDE, VS Code & Antigravity App

Latar belakang animasi ASCII yang hidup beserta pewarnaan antarmuka adaptif untuk **[Antigravity IDE](https://antigravity.google)**, **Visual Studio Code (VS Code / VS Code Insiders)**, dan **Antigravity Desktop App** — digambar sepenuhnya menggunakan karakter teks. Dilengkapi **110 tema**, unggah gambar/video lokal dengan ekstraksi palet warna otomatis, kontrol keterbacaan kode (*Readability Scrim*), serta **100% lokal tanpa telemetri**.

- **Repositori**: [`abirifqi0104-sketch/walpapper_vsc-antigravity-ide`](https://github.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide)
- **Spesifikasi Rekayasa (PRD, Arsitektur, UI/UX & Threat Model Keamanan)**: [`docs/IDE_ENGINEERING_SPEC.md`](docs/IDE_ENGINEERING_SPEC.md)
- **[Lihat demo dan pratinjau tema →](https://mix4o445.github.io/antigravity-ascii-wallpapers/)**

![Tema Jellyfish dengan panel pemilih tema terbuka](assets/picker.jpg)

> Proyek komunitas tidak resmi yang memperluas [`erlttt0/antigravity-ascii-wallpapers`](https://github.com/erlttt0/antigravity-ascii-wallpapers) dengan dukungan penuh **Antigravity IDE & Visual Studio Code** (Ekstensi Hybrid + Live Canvas Workbench Engine). Tidak berafiliasi dengan atau didukung oleh Google maupun Microsoft.

---

## Panduan Cepat — Antigravity IDE & Visual Studio Code (VS Code)

Clone repositori ini terlebih dahulu:
```bash
git clone https://github.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide.git
cd walpapper_vsc-antigravity-ide
```

### Opsi A — Layer 1: Ekstensi IDE (Tanpa Modifikasi File Instalasi)
Cocok untuk **Antigravity IDE** dan **Visual Studio Code** (`v1.90+`) jika Anda tidak ingin menyentuh file inti IDE:
- Menyediakan **Sidebar Theme Studio** dengan pratinjau animasi ASCII langsung, tombol cepat di Status Bar, Command Palette (`Ctrl+Alt+Shift+W`), serta penerapan `workbench.colorCustomizations` otomatis untuk seluruh 110 tema (popup IntelliSense & *hover* tetap *opaque* agar kode nyaman dibaca).
- Buka folder [`ide-extension/`](ide-extension/) di **Antigravity IDE** atau **VS Code** lalu tekan `F5`, atau paketkan menjadi `.vsix` (lihat [`ide-extension/README.md`](ide-extension/README.md)).

### Opsi B — Layer 2: Live Canvas Workbench Engine (Animasi ASCII di Belakang Monaco Editor)
Merender seluruh 110 tema animasi ASCII (beserta unggahan gambar/video lokal — `PNG`/`JPEG`/`WebP`/`GIF` di VS Code & Antigravity IDE; `MP4`/`WebM` di Antigravity IDE) langsung di belakang Monaco Editor dan panel IDE. Dilengkapi **Readability Scrim** (`0%–92%`), **Calm Editor Zone**, panel pemilih tema melayang (**`Ctrl+Alt+W`**), serta jendela Pengaturan (**`Alt+Shift+S`**). 100% patuh terhadap **CSP ketat** (`script-src 'self'`) dan **Trusted Types** (`require-trusted-types-for 'script'`) tanpa melemahkan keamanan IDE.

**Windows (PowerShell):**
```powershell
# Tutup Antigravity IDE / VS Code terlebih dahulu, lalu cek semua IDE yang terdeteksi
node .\ide\manage-ide-wallpapers.cjs verify --target all

# Pasang ke Antigravity IDE saja
.\ide\install-ide.ps1 -Action install -Target antigravity

# Pasang ke Visual Studio Code (VS Code) saja
.\ide\install-ide.ps1 -Action install -Target vscode

# Pasang ke Antigravity IDE dan VS Code sekaligus
.\ide\install-ide.ps1 -Action install -Target all

# Opsional: aktifkan juga pada panel Jetski Agent milik Antigravity IDE
.\ide\install-ide.ps1 -Action install -Target antigravity -IncludeAgent

# Kembalikan file asli kapan saja (antigravity | vscode | vscode-insiders | all)
.\ide\install-ide.ps1 -Action uninstall -Target all
```

**macOS / Linux:**
```bash
./ide/install-ide.sh verify --target all
./ide/install-ide.sh install --target vscode
./ide/install-ide.sh install --target antigravity
./ide/install-ide.sh install --target all
./ide/install-ide.sh uninstall --target all
```

> **Catatan tentang notifikasi "installation appears to be corrupt":** Antigravity IDE dan VS Code menyertakan *checksum* integritas di `product.json`. Saat Layer 2 aktif, IDE mungkin menampilkan notifikasi satu kali yang bisa ditutup aman melalui ikon gerigi → *"Don't Show Again"*. Installer ini sengaja **tidak** memanipulasi `product.json` dan selalu menyimpan *backup* terverifikasi SHA-256 agar proses `uninstall` bersih 100%.

### Menjalankan Pengujian Otomatis (Fungsional & Keamanan)
```bash
node tests/ide-wallpapers.test.cjs
node tests/manage-wallpapers.test.cjs
```

---

## Fitur Utama

- **110 tema animasi langsung**: 29 tema terang (*light*) dan 81 tema gelap (*dark*), termasuk **Your background** (unggah gambar/video lokal `PNG`, `JPEG`, `WebP`, `GIF`, `MP4`, atau `WebM` yang dapat ditampilkan sebagai ASCII berwarna dinamis atau gambar redup dengan ekstraksi palet warna otomatis). Mencakup seluruh set asli (*Cloud Drift*, *Aurora*, *Honu Lagoon*, *Koi Pond*, *Jellyfish*, *Sakura*, *Fireflies*, *Moonlit*, *Ember Dunes*, *Night Rain*, *Snowfall*, *Digital Rain*, *Retro Sunset*, *Starry Catnap*, *Neon Alley*, *Black Hole*, *Blueprint*, *Ink Wash*, *Zen Garden*, dll.) ditambah 56 tema *Extras* termasuk **Full Solar System** (*Mercury* hingga *Neptune*), *Cyber Synthwave*, *Emerald Matrix*, *Tokyo Rain*, *Midnight Torii*, *Acrylic Glass*, *Neon Equalizer*, *Forest Pulse EQ*, dan *Antigravity Core*.
- **Pemilih tema (*Sidebar / Floating Picker*)**: Dapat dicari berdasarkan nama maupun tag (`planet`, `glass`, `audio`, `japan`), dikelompokkan dalam 7 kategori (*Scenes*, *Solar System*, *Sea & Ocean*, *Nature*, *Space & Sci-Fi*, *Abstract & EQ*, *Minimal & Glass*), lengkap dengan tab **All / ★ Favs / Dark / Light / Minimal**, tombol **Shuffle**, dan pratinjau animasi langsung.
- **Keterbacaan kode prioritas utama (khusus IDE)**:
  - **Readability Scrim (`0%–92%`)**: Lapisan peredup adaptif agar *syntax highlighting* di Monaco Editor tetap tajam dan nyaman dibaca.
  - **Calm Editor Zone**: Meredam gerakan di area tengah editor tempat kode berada.
  - **Surface Scope**: Pilih penerapan pada *Editor + Workbench Chrome*, *Code Editor Only*, atau *Workbench Chrome Only*.
- **Kontrol penuh**: **Pause/Resume**, intensitas animasi, gaya karakter (**ASCII**, **Braille**, **Blocks**, **Katakana**), kepadatan grid (**Fine**, **Normal**, **Chunky**), serta tombol **Off** untuk kembali ke tampilan bawaan seketika.
- **Hemat CPU & baterai**: Berjalan stabil di 30 fps saat aktif, melambat ke 10 fps saat jendela di latar belakang, berhenti otomatis saat jendela tersembunyi (*hidden*), menjaga beban CPU tidak melebihi ~1/3 inti prosesor, serta menghormati pengaturan *Reduced Motion* sistem operasi.
- **Keamanan & privasi (Cybersecurity Hardened)**:
  - Nol penggunaan `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval()`, atau `new Function()` pada runtime IDE & webview ekstensi (lolos penuh terhadap *Trusted Types* & bebas DOM-XSS).
  - Allowlist MIME ketat untuk unggah media (memblokir `SVG`, `HTML`, dan `JS`) dengan batas ukuran (`30 MB` gambar / `200 MB` video).
  - Proteksi *symlink* (`lstatSync`), penulisan atomik (*temp + rename*), dan verifikasi hash SHA-256 pada *backup* & *receipt*.
  - Tidak ada kode, percakapan, atau berkas yang dikirim keluar dari perangkat Anda.
- **Fitur khusus Antigravity Desktop App**: *Animated Model Intelligence Slider*, *Conversation Dial* di tepi kiri, *Clean Start Screen* (`Alt+Shift+C`), *Acrylic Glass* & *Audio-Reactive Equalizer* (Windows), indikator kuota model, serta pembaruan otomatis.

| | | |
|---|---|---|
| ![Aurora](assets/aurora.jpg) | ![Ember Dunes](assets/dunes.jpg) | ![Koi Pond](assets/koi.jpg) |
| ![Sakura](assets/sakura.jpg) | ![Night Rain](assets/rain.jpg) | ![Retro Sunset](assets/retro.jpg) |

---

## Persyaratan Sistem

- **Sistem Operasi**: Windows, macOS, atau Linux.
- **Node.js**: Versi 18 atau lebih baru ([unduh Node.js](https://nodejs.org)).
- **Aplikasi Target** (terdeteksi otomatis di lokasi standar, atau bisa dikirim manual lewat argumen/variabel lingkungan `ANTIGRAVITY_IDE_PATH`, `VSCODE_APP_PATH`, atau `ANTIGRAVITY_APP_PATH`):
  - **Antigravity IDE**: `%LOCALAPPDATA%\Programs\Antigravity IDE` (Windows), `/Applications/Antigravity IDE.app` (macOS), `/opt/Antigravity IDE` (Linux).
  - **Visual Studio Code**: `%LOCALAPPDATA%\Programs\Microsoft VS Code` (termasuk struktur folder *commit hash* via `bin\code.cmd`), `/Applications/Visual Studio Code.app` (macOS), `/usr/share/code` (Linux).
  - **Antigravity Desktop App**: `%LOCALAPPDATA%\Programs\antigravity` (Windows), `/Applications/Antigravity.app` (macOS *unsigned*), `/opt/Antigravity` (Linux).

---

## Instalasi untuk Antigravity Desktop App

Tutup Antigravity Desktop App sepenuhnya, lalu jalankan perintah berikut:

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.ps1 | iex
```

**Linux (dan macOS *unsigned*):**
```bash
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash
```

**Atau dari folder lokal:**
```powershell
# Windows
.\install.ps1
# atau langsung:
node .\manage-wallpapers.cjs install
```
```bash
# Linux / macOS
./install.sh
# atau langsung:
node manage-wallpapers.cjs install
```

### Menghapus (*Uninstall*) — Antigravity Desktop App
```powershell
# Windows (PowerShell)
$env:ASCII_WALLPAPERS_ACTION = "uninstall"; irm https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.ps1 | iex
```
```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash -s -- uninstall
```
Atau secara lokal: `node manage-wallpapers.cjs restore` (`uninstall` adalah alias untuk `restore`).

---

## Struktur Proyek

| Berkas / Folder | Fungsi |
|---|---|
| `wallpaper-scenes.js` | 110 renderer scene ASCII Canvas2D (termasuk sampler gambar/video kustom) |
| `shared/themes-catalog.js` | Katalog bersama 110 tema, kategori, tag pencarian, validator media & pemeta warna IDE |
| `ide/ide-wallpapers-runtime.js` | Runtime *Live Canvas* yang patuh Trusted Types & CSP ketat untuk Antigravity IDE & VS Code |
| `ide/manage-ide-wallpapers.cjs` | CLI installer aman (`install`, `verify`, `status`, `restore`/`uninstall`) untuk Antigravity IDE & VS Code |
| `ide/install-ide.ps1` & `ide/install-ide.sh` | Skrip *wrapper* PowerShell & Bash untuk instalasi cepat di IDE |
| `ide-extension/` | Ekstensi mandiri untuk Antigravity IDE & VS Code (*Sidebar Theme Studio*, Status Bar, Command Palette, `workbench.colorCustomizations`) |
| `docs/IDE_ENGINEERING_SPEC.md` | Dokumen spesifikasi lengkap: PRD, Arsitektur Hybrid, UI/UX Readability & Threat Model Keamanan |
| `tests/ide-wallpapers.test.cjs` | Pengujian otomatis fungsional, integrasi & audit keamanan statis untuk Antigravity IDE & VS Code |
| `ascii-wallpapers.js`, `model-slider.js`, `wallpapers-main.js`, `manage-wallpapers.cjs` | Modul dan installer untuk Antigravity Desktop App (`app.asar`) |
| `tests/manage-wallpapers.test.cjs` | Pengujian unit installer Antigravity Desktop App |

---

## Kredit & Kontributor

- Proyek dasar Antigravity Desktop App oleh **[erlttt0/antigravity-ascii-wallpapers](https://github.com/erlttt0/antigravity-ascii-wallpapers)** dan **[NoelDeinhammer](https://github.com/NoelDeinhammer)** (`SplxtSmly.`) atas kontribusi 50+ tema *Extras*, panel pengaturan, dan *conversation dial*.
- Pengembangan dukungan **Antigravity IDE & Visual Studio Code** (Arsitektur Hybrid, Ekstensi, *Live Canvas Engine*, *Security Hardening*, dan *Test Suite*) di repositori **[abirifqi0104-sketch/walpapper_vsc-antigravity-ide](https://github.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide)**.

## Lisensi

MIT. Lihat berkas [LICENSE](LICENSE).
