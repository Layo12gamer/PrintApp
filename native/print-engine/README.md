# Print App Native Windows Print Engine

Windows-only helper integrated into the Electron desktop application.

- Enumerates Windows-installed printers and driver-reported paper/duplex capabilities.
- Opens PDFs with PDFium and renders pages directly to the printer device context through the Windows PrintDocument/GDI pipeline. It does not use Chromium webContents.print() or create intermediate full-page PNGs.
- Sends jobs to the selected Windows printer and driver.
- Supports printer selection, copies, collation, color/grayscale, duplex when supported, driver paper sizes, and driver-reported resolution presets.

## Build

On Windows with .NET 8 SDK:

    dotnet publish native/print-engine/PrintApp.PrintEngine.csproj -c Release -r win-x64 --self-contained true -o native/print-engine/publish

The release workflow builds the helper before electron-builder packages it.

## Initial integration limitations

- Advanced ink/media profiles remain controlled by the installed printer driver.
- Mixed-size PDF pages are fitted to the selected/default sheet; automatic per-page tray/media switching is a later enhancement.
- A Windows build and physical-printer test are required before production readiness can be claimed.
