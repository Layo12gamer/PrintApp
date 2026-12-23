const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');
const { execFile } = require('node:child_process');
const express = require('express');
const http = require('node:http');
const { autoUpdater } = require('electron-updater');

let mainWindow;
let localServer;
let localOrigin;
let updateCheckStarted = false;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('printapp:update-status', payload);
  }
}

function startLocalAppServer() {
  return new Promise((resolve, reject) => {
    const distDirectory = path.join(__dirname, '..', 'dist');
    const serverApp = express();
    serverApp.disable('x-powered-by');
    serverApp.use(express.static(distDirectory, { index: false, fallthrough: true }));
    serverApp.get('*', (_request, response) => {
      response.sendFile(path.join(distDirectory, 'index.html'));
    });

    localServer = http.createServer(serverApp);
    localServer.once('error', reject);
    localServer.listen(0, '127.0.0.1', () => {
      const address = localServer.address();
      if (!address || typeof address === 'string') {
        reject(new Error('No se pudo iniciar el servidor local de Print App.'));
        return;
      }
      localOrigin = `http://127.0.0.1:${address.port}`;
      resolve(localOrigin);
    });
  });
}

let updaterPrefs = { autoCheck: true, autoDownload: true };

async function loadUpdaterPrefs() {
  try {
    const raw = await fs.readFile(path.join(app.getPath('userData'), 'updater-prefs.json'), 'utf8');
    const parsed = JSON.parse(raw);
    updaterPrefs = {
      autoCheck: parsed.autoCheck !== false,
      autoDownload: parsed.autoDownload !== false,
    };
  } catch {
    updaterPrefs = { autoCheck: true, autoDownload: true };
  }
  return updaterPrefs;
}

async function saveUpdaterPrefs(patch = {}) {
  updaterPrefs = {
    autoCheck: typeof patch.autoCheck === 'boolean' ? patch.autoCheck : updaterPrefs.autoCheck,
    autoDownload: typeof patch.autoDownload === 'boolean' ? patch.autoDownload : updaterPrefs.autoDownload,
  };
  autoUpdater.autoDownload = updaterPrefs.autoDownload;
  try {
    await fs.mkdir(app.getPath('userData'), { recursive: true });
    await fs.writeFile(
      path.join(app.getPath('userData'), 'updater-prefs.json'),
      JSON.stringify(updaterPrefs, null, 2),
      'utf8'
    );
  } catch {
    // Non-fatal preference save error
  }
  return updaterPrefs;
}

function configureUpdater() {
  if (!app.isPackaged || updateCheckStarted) return;
  updateCheckStarted = true;
  autoUpdater.autoDownload = updaterPrefs.autoDownload;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ state: 'checking' }));
  autoUpdater.on('update-available', (info) => sendUpdateStatus({
    state: 'available',
    version: info.version,
    releaseName: info.releaseName,
    releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined,
    autoDownload: autoUpdater.autoDownload,
  }));
  autoUpdater.on('update-not-available', (info) => sendUpdateStatus({
    state: 'current',
    version: info.version,
  }));
  autoUpdater.on('download-progress', (progress) => sendUpdateStatus({
    state: 'downloading',
    percent: Math.round(progress.percent),
    transferred: progress.transferred,
    total: progress.total,
    bytesPerSecond: progress.bytesPerSecond,
  }));
  autoUpdater.on('update-downloaded', (info) => sendUpdateStatus({
    state: 'downloaded',
    version: info.version,
    message: 'Actualización lista. Puedes instalar y reiniciar ahora o al cerrar Print App.',
  }));
  autoUpdater.on('error', (error) => sendUpdateStatus({
    state: 'error',
    message: error && error.message ? error.message : 'No se pudo comprobar la actualización.',
  }));
  if (updaterPrefs.autoCheck) {
    autoUpdater.checkForUpdates().catch((error) => {
      sendUpdateStatus({ state: 'error', message: error.message });
    });
  }
}

async function printPdfSilently(pdfBytes, jobTitle, printOptions = {}) {
  const safeTitle = String(jobTitle || 'Documento')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .trim()
    .slice(0, 90) || 'Documento';
  const tempDirectory = path.join(os.tmpdir(), 'PrintApp', 'print-jobs');
  await fs.mkdir(tempDirectory, { recursive: true });
  const filePath = path.join(tempDirectory, `${safeTitle}-${Date.now()}.pdf`);
  await fs.writeFile(filePath, Buffer.from(pdfBytes));

  const printWindow = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    autoHideMenuBar: true,
    webPreferences: { plugins: true, contextIsolation: true, nodeIntegration: false, sandbox: true }
  });

  try {
    await printWindow.loadURL(require('node:url').pathToFileURL(filePath).toString());
    const settleMs = Math.min(1150, 320 + Math.round((pdfBytes?.length || 0) / 14000));
    await new Promise(resolve => setTimeout(resolve, settleMs));

    const formatDimensionsMicrons = {
      Carta: { width: 215900, height: 279400 },
      A4: { width: 210000, height: 297000 },
      Oficio: { width: 216000, height: 330000 },
      Legal: { width: 215900, height: 355600 },
      A3: { width: 297000, height: 420000 }
    };

    let resolvedPageSize = formatDimensionsMicrons[printOptions.paperFormat] || { width: 210000, height: 297000 };
    if (
      typeof printOptions.pageWidthMm === 'number' &&
      typeof printOptions.pageHeightMm === 'number' &&
      printOptions.pageWidthMm > 10 &&
      printOptions.pageHeightMm > 10
    ) {
      resolvedPageSize = {
        width: Math.round(printOptions.pageWidthMm * 1000),
        height: Math.round(printOptions.pageHeightMm * 1000)
      };
    } else if (printOptions.orientation === 'horizontal') {
      resolvedPageSize = {
        width: Math.max(resolvedPageSize.width, resolvedPageSize.height),
        height: Math.min(resolvedPageSize.width, resolvedPageSize.height)
      };
    }

    const options = {
      silent: true,
      printBackground: true,
      copies: Math.max(1, Math.min(999, Number(printOptions.copies) || 1)),
      collate: printOptions.collate !== false,
      // Generated PDF pages already carry exact physical width x height orientation.
      landscape: false,
      margins: { marginType: 'none' },
      pageSize: resolvedPageSize,
      scaleFactor: 100,
      color: printOptions.colorMode !== 'grayscale',
      duplexMode: printOptions.duplex === 'double' ? (printOptions.orientation === 'horizontal' ? 'shortEdge' : 'longEdge') : 'simplex',
      dpi: { horizontal: printOptions.quality === 'high' ? 300 : printOptions.quality === 'normal' ? 150 : 72,
             vertical: printOptions.quality === 'high' ? 300 : printOptions.quality === 'normal' ? 150 : 72 }
    };

    await new Promise((resolve, reject) => {
      printWindow.webContents.print(options, (success, failureReason) => {
        if (success) resolve();
        else reject(new Error(failureReason || 'Windows no pudo enviar el documento a la impresora predeterminada.'));
      });
    });
    return { printed: true };
  } finally {
    if (!printWindow.isDestroyed()) printWindow.close();
    setTimeout(() => fs.unlink(filePath).catch(() => undefined), 60000);
  }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: false,
    backgroundColor: '#07050D',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(localOrigin)) return;
    event.preventDefault();
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
  });
  await mainWindow.loadURL(localOrigin);
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('printapp:get-version', () => app.getVersion());
ipcMain.handle('printapp:print-pdf', async (_event, bytes, jobTitle, printOptions) => {
  try {
    return await printPdfSilently(bytes, jobTitle, printOptions);
  } catch (error) {
    return { printed: false, message: error instanceof Error ? error.message : 'No se pudo enviar el PDF a imprimir.' };
  }
});
ipcMain.handle('printapp:check-for-updates', async () => {
  if (!app.isPackaged) return { state: 'development', message: 'Las actualizaciones automáticas están disponibles en el instalador de Windows.' };
  try {
    const result = await autoUpdater.checkForUpdates();
    return { state: result ? 'checking' : 'unknown', version: result?.updateInfo?.version };
  } catch (error) {
    return { state: 'error', message: error.message };
  }
});
ipcMain.handle('printapp:download-update', async () => {
  if (!app.isPackaged) return { state: 'development', message: 'Disponible solo en la aplicación instalada.' };
  try {
    await autoUpdater.downloadUpdate();
    return { state: 'downloading' };
  } catch (error) {
    return { state: 'error', message: error instanceof Error ? error.message : 'No se pudo iniciar la descarga.' };
  }
});
ipcMain.handle('printapp:install-update', () => {
  if (!app.isPackaged) return { ok: false, message: 'Disponible solo en la aplicación instalada.' };
  try {
    if (localServer) localServer.close();
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'No se pudo iniciar la instalación.' };
  }
});
ipcMain.handle('printapp:set-updater-prefs', async (_event, prefs) => {
  return await saveUpdaterPrefs(prefs);
});
ipcMain.handle('printapp:open-releases', async () => {
  await shell.openExternal('https://github.com/Layo12gamer/PrintApp/releases/latest');
});
ipcMain.handle('printapp:select-cv-repo-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Seleccionar carpeta para el Repositorio de CV',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths?.[0]) {
    return { canceled: true };
  }
  return { canceled: false, folderPath: result.filePaths[0] };
});
ipcMain.handle('printapp:save-file-to-folder', async (_event, folderPath, fileName, bytes) => {
  try {
    if (typeof folderPath !== 'string' || !folderPath.trim()) {
      return { ok: false, message: 'Carpeta no válida.' };
    }
    const safeName = path.basename(String(fileName || 'CV.pdf')).replace(/[<>:"/\\|?*\x00-\x1F]/g, '').trim() || 'CV.pdf';
    await fs.mkdir(folderPath, { recursive: true });
    const targetPath = path.join(folderPath, safeName);
    await fs.writeFile(targetPath, Buffer.from(bytes));
    return { ok: true, filePath: targetPath };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'No se pudo guardar el archivo.' };
  }
});
ipcMain.handle('printapp:open-folder', async (_event, folderPath) => {
  try {
    if (typeof folderPath !== 'string' || !folderPath.trim()) return { ok: false };
    const errMsg = await shell.openPath(folderPath);
    return { ok: !errMsg, message: errMsg || undefined };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'No se pudo abrir la carpeta.' };
  }
});

function runWindowsPowerShell(script, envVars = {}, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') {
      reject(new Error('La conexión directa WIA con impresoras/escáneres físicos solo está disponible en Windows.'));
      return;
    }
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-STA', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        timeout: timeoutMs,
        maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, ...envVars },
      },
      (error, stdout, stderr) => {
        if (error) {
          const detail = (stderr || stdout || error.message || '').trim();
          reject(new Error(detail || 'No se pudo comunicar con el servicio de escáner de Windows (WIA).'));
          return;
        }
        resolve(stdout.trim());
      }
    );
  });
}

function getSafeWiaProp(scriptVarName, propNameLiteral) {
  return `$(try { (${scriptVarName}.Properties | Where-Object { $_.Name -eq '${propNameLiteral}' } | Select-Object -First 1).Value } catch { '' })`;
}

async function listWiaScanners() {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      supported: false,
      devices: [],
      message: 'El puente WIA nativo solo se ejecuta en Windows.',
    };
  }
  const psScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$dm = New-Object -ComObject WIA.DeviceManager
$list = @()
foreach ($d in $dm.DeviceInfos) {
  if ($d.Type -eq 1) {
    $name = ${getSafeWiaProp('$d', 'Name')}
    $mfg = ${getSafeWiaProp('$d', 'Manufacturer')}
    $desc = ${getSafeWiaProp('$d', 'Description')}
    $port = ${getSafeWiaProp('$d', 'Port')}
    $list += [PSCustomObject]@{
      id = [string]$d.DeviceID
      name = $(if ($name) { [string]$name } else { [string]$desc })
      manufacturer = [string]$mfg
      description = [string]$desc
      port = [string]$port
      driverType = 'wia'
    }
  }
}
$list | ConvertTo-Json -Compress -Depth 3
`;
  try {
    const raw = await runWindowsPowerShell(psScript, {}, 12000);
    if (!raw) {
      return {
        ok: true,
        supported: true,
        devices: [],
        message: 'No se detectaron escáneres WIA activos. Verifica que tu impresora multifunción esté encendida y conectada.',
      };
    }
    const parsed = JSON.parse(raw);
    const devices = Array.isArray(parsed) ? parsed : [parsed];
    return {
      ok: true,
      supported: true,
      devices: devices.filter((d) => d && d.id).map((d) => ({
        id: String(d.id),
        name: String(d.name || d.description || 'Escáner WIA'),
        manufacturer: d.manufacturer ? String(d.manufacturer) : undefined,
        description: d.description ? String(d.description) : undefined,
        port: d.port ? String(d.port) : undefined,
        driverType: 'wia',
      })),
    };
  } catch (error) {
    return {
      ok: false,
      supported: true,
      devices: [],
      message: error instanceof Error ? error.message : 'No se pudieron consultar los escáneres de Windows.',
    };
  }
}

async function checkWiaScannerConnection(deviceId) {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      connected: false,
      supported: false,
      message: 'La verificación WIA solo está disponible en Windows.',
    };
  }
  const safeId = typeof deviceId === 'string' ? deviceId.trim().slice(0, 260) : '';
  if (!safeId) {
    return {
      ok: false,
      connected: false,
      supported: true,
      message: 'Selecciona primero un escáner o impresora multifunción.',
    };
  }
  const psScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$targetId = $env:PRINTAPP_SCAN_DEVICE_ID
$dm = New-Object -ComObject WIA.DeviceManager
$info = $null
foreach ($d in $dm.DeviceInfos) {
  if ([string]$d.DeviceID -eq $targetId) { $info = $d; break }
}
if ($null -eq $info) {
  throw 'El escáner seleccionado ya no aparece conectado.'
}
$dev = $info.Connect()
$name = ${getSafeWiaProp('$info', 'Name')}
$itemsCount = [int]$dev.Items.Count
$caps = $(try { ($dev.Properties | Where-Object { $_.PropertyID -eq 3087 } | Select-Object -First 1).Value } catch { 0 })
$hasFeeder = (($caps -band 1) -ne 0)
[PSCustomObject]@{
  connected = $true
  deviceName = $(if ($name) { [string]$name } else { 'Escáner WIA' })
  itemsCount = $itemsCount
  hasFeeder = [bool]$hasFeeder
} | ConvertTo-Json -Compress
`;
  try {
    const raw = await runWindowsPowerShell(psScript, { PRINTAPP_SCAN_DEVICE_ID: safeId }, 15000);
    const parsed = JSON.parse(raw || '{}');
    return {
      ok: true,
      connected: Boolean(parsed.connected),
      supported: true,
      deviceName: parsed.deviceName || undefined,
      itemsCount: Number(parsed.itemsCount) || 1,
      hasFeeder: Boolean(parsed.hasFeeder),
      message: parsed.itemsCount > 0
        ? 'Conexión verificada: el escáner está encendido y listo para digitalizar.'
        : 'Dispositivo detectado, pero sin bandejas de escaneo listas. Revisa la tapa o driver.',
    };
  } catch (error) {
    return {
      ok: false,
      connected: false,
      supported: true,
      message: error instanceof Error
        ? error.message
        : 'No se pudo verificar la conexión con la impresora/escáner.',
    };
  }
}

async function acquireWiaScan(rawOptions = {}) {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      supported: false,
      message: 'El escaneo WIA directo requiere Print App en Windows.',
    };
  }
  const allowedDpis = [150, 200, 300, 600];
  const reqDpi = allowedDpis.includes(Number(rawOptions.dpi)) ? Number(rawOptions.dpi) : 300;
  const colorMode = ['color', 'grayscale', 'bw'].includes(rawOptions.colorMode)
    ? rawOptions.colorMode
    : 'color';
  const sourceMode = rawOptions.sourceMode === 'dialog' ? 'dialog' : 'silent';
  const safeDeviceId = typeof rawOptions.deviceId === 'string' ? rawOptions.deviceId.trim().slice(0, 260) : '';

  const scanDir = path.join(os.tmpdir(), 'PrintApp', 'scans');
  await fs.mkdir(scanDir, { recursive: true });
  const outPath = path.join(scanDir, `scan-${Date.now()}.png`);

  const psScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$targetId = $env:PRINTAPP_SCAN_DEVICE_ID
$dpi = [int]$env:PRINTAPP_SCAN_DPI
$colorMode = $env:PRINTAPP_SCAN_COLOR
$sourceMode = $env:PRINTAPP_SCAN_MODE
$outFile = $env:PRINTAPP_SCAN_OUT
$pngGuid = '{B96B3CAF-0728-11D3-9D7B-0000F81EF32E}'

$intent = 1
if ($colorMode -eq 'grayscale') { $intent = 2 }
elseif ($colorMode -eq 'bw') { $intent = 4 }

$img = $null
$usedName = 'Escáner WIA'

if ($sourceMode -eq 'dialog') {
  $dlg = New-Object -ComObject WIA.CommonDialog
  $img = $dlg.ShowAcquireImage(1, $intent, 65536, $pngGuid, $false, $true, $false)
  if ($null -eq $img) {
    Write-Output '{"canceled":true}'
    exit 0
  }
} else {
  $dm = New-Object -ComObject WIA.DeviceManager
  $info = $null
  foreach ($d in $dm.DeviceInfos) {
    if ($d.Type -eq 1) {
      if ([string]::IsNullOrEmpty($targetId) -or [string]$d.DeviceID -eq $targetId) {
        $info = $d
        break
      }
    }
  }
  if ($null -eq $info) {
    throw 'No se encontró un escáner activo conectado.'
  }
  $usedName = $(try { ($info.Properties | Where-Object { $_.Name -eq 'Name' } | Select-Object -First 1).Value } catch { 'Escáner WIA' })
  $dev = $info.Connect()
  if ($dev.Items.Count -lt 1) {
    throw 'El escáner no expuso ninguna bandeja o cama plana lista.'
  }
  $item = $dev.Items.Item(1)
  foreach ($prop in $item.Properties) {
    try {
      if ($prop.PropertyID -eq 6146 -and -not $prop.IsReadOnly) { $prop.Value = $intent }
      elseif ($prop.PropertyID -eq 6147 -and -not $prop.IsReadOnly) { $prop.Value = $dpi }
      elseif ($prop.PropertyID -eq 6148 -and -not $prop.IsReadOnly) { $prop.Value = $dpi }
    } catch { }
  }
  try {
    $img = $item.Transfer($pngGuid)
  } catch {
    $img = $item.Transfer()
  }
}

if ($null -eq $img) {
  throw 'El escáner no devolvió ninguna imagen.'
}

if ($img.FormatID -ne $pngGuid) {
  $ip = New-Object -ComObject WIA.ImageProcess
  $ip.Filters.Add($ip.FilterInfos.Item('Convert').FilterID)
  $ip.Filters.Item(1).Properties.Item('FormatID').Value = $pngGuid
  $img = $ip.Apply($img)
}

if (Test-Path $outFile) { Remove-Item -Force $outFile }
$img.SaveFile($outFile)

[PSCustomObject]@{
  canceled = $false
  deviceName = [string]$usedName
} | ConvertTo-Json -Compress
`;

  try {
    const raw = await runWindowsPowerShell(
      psScript,
      {
        PRINTAPP_SCAN_DEVICE_ID: safeDeviceId,
        PRINTAPP_SCAN_DPI: String(reqDpi),
        PRINTAPP_SCAN_COLOR: colorMode,
        PRINTAPP_SCAN_MODE: sourceMode,
        PRINTAPP_SCAN_OUT: outPath,
      },
      95000
    );
    const meta = JSON.parse(raw || '{}');
    if (meta.canceled) {
      return { ok: false, supported: true, canceled: true, message: 'Escaneo cancelado por el usuario.' };
    }
    const bytes = await fs.readFile(outPath);
    if (!bytes || bytes.length < 256) {
      return {
        ok: false,
        supported: true,
        message: 'La imagen recibida del escáner está vacía o incompleta. Intenta de nuevo.',
      };
    }
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    return {
      ok: true,
      supported: true,
      bytes: new Uint8Array(bytes),
      mimeType: 'image/png',
      fileName: `Escaneo_${stamp}.png`,
      deviceName: meta.deviceName || 'Escáner WIA',
    };
  } catch (error) {
    return {
      ok: false,
      supported: true,
      message: error instanceof Error
        ? error.message
        : 'No se pudo completar el escaneo desde la impresora.',
    };
  } finally {
    fs.unlink(outPath).catch(() => undefined);
  }
}

ipcMain.handle('printapp:list-scanners', async () => listWiaScanners());
ipcMain.handle('printapp:check-scanner', async (_event, deviceId) => checkWiaScannerConnection(deviceId));
ipcMain.handle('printapp:scan-document', async (_event, options) => acquireWiaScan(options));

app.whenReady().then(async () => {
  try {
    await loadUpdaterPrefs();
    await startLocalAppServer();
    await createWindow();
    configureUpdater();
  } catch (error) {
    console.error('No se pudo iniciar Print App:', error);
    app.quit();
  }
  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) await createWindow();
  });
});
app.on('before-quit', () => {
  if (localServer) localServer.close();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
