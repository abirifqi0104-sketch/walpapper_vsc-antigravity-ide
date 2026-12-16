# Ekstensi ASCII Wallpapers — Antigravity IDE & VS Code

**Layer 1** dari Arsitektur Hybrid. Bekerja langsung di **Antigravity IDE** maupun **Visual Studio Code** (`v1.90+`) **tanpa memodifikasi file instalasi IDE** sama sekali.

## Fitur
- **Sidebar Theme Studio**: Pratinjau animasi ASCII langsung dari seluruh 110 tema di Activity Bar.
- **Pewarnaan IDE Otomatis**: Menerapkan `workbench.colorCustomizations` yang serasi pada Editor, Sidebar, Activity Bar, Title Bar, Status Bar, Panel, dan Terminal sambil menjaga popup IntelliSense & *hover* tetap *opaque* dan tajam dibaca.
- **Command Palette & Status Bar**: Klik indikator tema di Status Bar atau tekan `Ctrl+Alt+Shift+W` (`Cmd+Alt+Shift+W` di macOS) untuk mencari dan mengganti tema dengan cepat.
- **Sinergi Live Canvas**: Aktifkan opsi **Translucent colors** saat dipadukan dengan *Live Canvas Workbench Engine* opsional (`../ide/manage-ide-wallpapers.cjs`).

## Cara Menjalankan di Antigravity IDE atau VS Code
1. Buka folder `ide-extension` di **Antigravity IDE** atau **Visual Studio Code** lalu tekan `F5` (*Extension Development Host*), **atau**
2. Paketkan menjadi berkas `.vsix` (salin `../wallpaper-scenes.js` dan `../shared/themes-catalog.js` ke folder `media/` terlebih dahulu jika ingin membuat `.vsix` mandiri, lalu jalankan `npx @vscode/vsce package`), kemudian pasang melalui **Extensions → Install from VSIX...**.
