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

const FIXED_APP_PORTS = [48920, 48922, 48924, 48926, 0];
const USER_SETTINGS_FILE = () => path.join(app.getPath('userData'), 'user-settings.json');

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('printapp:update-status', payload);
  }
}

async function readPersistentSettingsFile() {
  try {
    const raw = await fs.readFile(USER_SETTINGS_FILE(), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Missing or unreadable backup file
  }
  return null;
}

async function writePersistentSettingsFile(settingsObj) {
  if (!settingsObj || typeof settingsObj !== 'object') return { ok: false };
  try {
    const dir = app.getPath('userData');
    await fs.mkdir(dir, { recursive: true });
    const targetPath = USER_SETTINGS_FILE();
    const tempPath = `${targetPath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(settingsObj, null, 2), 'utf8');
    await fs.rename(tempPath, targetPath);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'No se pudo respaldar configuración.' };
  }
}

function listenOnPreferredPort(serverApp) {
  return new Promise((resolve, reject) => {
    let idx = 0;
    const tryNextPort = () => {
      if (idx >= FIXED_APP_PORTS.length) {
        reject(new Error('No se encontró un puerto local disponible para Print App.'));
        return;
      }
      const port = FIXED_APP_PORTS[idx++];
      const server = http.createServer(serverApp);
      server.once('error', (err) => {
        if (err && (err.code === 'EADDRINUSE' || err.code === 'EACCES') && idx < FIXED_APP_PORTS.length) {
          tryNextPort();
        } else {
          reject(err);
        }
      });
      server.listen(port, '127.0.0.1', () => {
        resolve(server);
      });
    };
    tryNextPort();
  });
}

async function startLocalAppServer() {
  const distDirectory = path.join(__dirname, '..', 'dist');
  const serverApp = express();
  serverApp.disable('x-powered-by');
  serverApp.use(express.static(distDirectory, { index: false, fallthrough: true }));
  serverApp.get('*', (_request, response) => {
    response.sendFile(path.join(distDirectory, 'index.html'));
  });

  localServer = await listenOnPreferredPort(serverApp);
  const address = localServer.address();
  if (!address || typeof address === 'string') {
    throw new Error('No se pudo iniciar el servidor local de Print App.');
  }
  localOrigin = `http://127.0.0.1:${address.port}`;
  return localOrigin;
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
  autoUpdater.disableDifferentialDownload = false;
  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ state: 'checking', checkedAt: Date.now() }));
  autoUpdater.on('update-available', (info) => sendUpdateStatus({
    state: 'available',
    version: info.version,
    releaseName: info.releaseName,
    releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined,
    autoDownload: autoUpdater.autoDownload,
    checkedAt: Date.now(),
  }));
  autoUpdater.on('update-not-available', (info) => sendUpdateStatus({
    state: 'current',
    version: info.version,
    checkedAt: Date.now(),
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
    message: 'Actualización lista. Se reemplazarán solo los archivos necesarios conservando tu tema y proyectos.',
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
    .replace(/[<>:"/\\\\|?*\\x00-\\x1F]/g, '_')
    .trim()
    .slice(0, 90) || 'Documento';
  const pdfBuffer = Buffer.from(pdfBytes || []);
  if (pdfBuffer.length < 8 || pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('El archivo generado no es un PDF válido. No se enviará a la impresora.');
  }

  const tempDirectory = path.join(os.tmpdir(), 'PrintApp', 'print-jobs');
  await fs.mkdir(tempDirectory, { recursive: true });
  const filePath = path.join(tempDirectory, `${safeTitle}-${Date.now()}.pdf`);
  await fs.writeFile(filePath, pdfBuffer);

  // Keep the PDF visible and let Windows show its real print dialog. Silent printing
  // hid paper/scale choices and made it impossible for users to catch driver mismatches.
  const printWindow = new BrowserWindow({
    show: true,
    width: 1100,
    height: 850,
    autoHideMenuBar: true,
    title: `Imprimir · ${safeTitle}`,
    parent: mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
    webPreferences: {
      plugins: true,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  try {
    // loadURL resolves after the PDF document has completed its navigation. Avoid
    // the previous file-size-based timeout, which could print before PDFium was ready.
    await printWindow.loadURL(require('node:url').pathToFileURL(filePath).toString());

    const formatDimensionsMicrons = {
      Carta: { width: 215900, height: 279400 },
      A4: { width: 210000, height: 297000 },
      Oficio: { width: 216000, height: 330000 },
      Legal: { width: 215900, height: 355600 },
      A3: { width: 297000, height: 420000 },
    };

    const hasExactUniformSize =
      printOptions.uniformPageSize !== false &&
      typeof printOptions.pageWidthMm === 'number' &&
      typeof printOptions.pageHeightMm === 'number' &&
      Number.isFinite(printOptions.pageWidthMm) &&
      Number.isFinite(printOptions.pageHeightMm) &&
      printOptions.pageWidthMm > 10 &&
      printOptions.pageHeightMm > 10;

    const customPageSize = hasExactUniformSize
      ? {
          width: Math.round(printOptions.pageWidthMm * 1000),
          height: Math.round(printOptions.pageHeightMm * 1000),
        }
      : null;

    // For Original/mixed-size documents, do not silently force A4 or the first
    // page's dimensions onto every page. Let the Windows dialog/printer defaults
    // handle the job while preserving each PDF page's own MediaBox.
    const namedPageSize = !customPageSize
      ? formatDimensionsMicrons[printOptions.paperFormat]
      : null;
    const pageSize = customPageSize || namedPageSize || undefined;

    const options = {
      silent: false,
      printBackground: true,
      copies: Math.max(1, Math.min(999, Number(printOptions.copies) || 1)),
      collate: printOptions.collate !== false,
      // PDF pages already contain their own orientation and physical page boxes.
      landscape: false,
      margins: { marginType: 'none' },
      ...(pageSize
        ? { pageSize }
        : { usePrinterDefaultPageSize: true }),
      scaleFactor: 100,
      color: printOptions.colorMode !== 'grayscale',
      duplexMode:
        printOptions.duplex === 'double'
          ? (printOptions.orientation === 'horizontal' ? 'shortEdge' : 'longEdge')
          : 'simplex',
      dpi: {
        horizontal: printOptions.quality === 'high' ? 300 : printOptions.quality === 'normal' ? 150 : 72,
        vertical: printOptions.quality === 'high' ? 300 : printOptions.quality === 'normal' ? 150 : 72,
      },
    };

    await new Promise((resolve, reject) => {
      printWindow.webContents.print(options, (success, failureReason) => {
        if (success) resolve();
        else reject(new Error(failureReason || 'La impresión fue cancelada o Windows no pudo enviar el documento a la impresora.'));
      });
    });
    return { printed: true };
  } finally {
    if (!printWindow.isDestroyed()) printWindow.close();
    setTimeout(() => fs.unlink(filePath).catch(() => undefined), 60000);
  }
}

async function createWindow() {
  const savedSettings = await readPersistentSettingsFile();
  const initialBg = savedSettings?.themeMode === 'light' ? '#F8FAFC' : '#07050D';
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: false,
    backgroundColor: initialBg,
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
ipcMain.handle('printapp:install-update', (_event, opts = {}) => {
  if (!app.isPackaged) return { ok: false, message: 'Disponible solo en la aplicación instalada.' };
  try {
    const runSilent = opts?.silent !== false;
    sendUpdateStatus({
      state: 'installing',
      message: 'Reemplazando archivos de Print App manteniendo tu tema y proyectos…',
    });
    if (localServer) localServer.close();
    if (scannerBridgeServer) scannerBridgeServer.close();
    setTimeout(() => {
      autoUpdater.quitAndInstall(runSilent, true);
    }, 180);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'No se pudo iniciar la instalación.' };
  }
});
ipcMain.handle('printapp:set-updater-prefs', async (_event, prefs) => {
  return await saveUpdaterPrefs(prefs);
});
ipcMain.handle('printapp:load-persistent-settings', async () => {
  return await readPersistentSettingsFile();
});
ipcMain.handle('printapp:save-persistent-settings', async (_event, settingsObj) => {
  return await writePersistentSettingsFile(settingsObj);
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

function extractMarkedJson(stdout) {
  const match = String(stdout || '').match(/__PRINTAPP_JSON_START__\s*([\s\S]*?)\s*__PRINTAPP_JSON_END__/);
  if (match && match[1]) return match[1].trim();
  return String(stdout || '').trim();
}

function translateWiaError(rawMessage) {
  const msg = String(rawMessage || '').trim();
  const upper = msg.toUpperCase();
  if (upper.includes('0X80210003') || upper.includes('PAPER_EMPTY')) {
    return 'No se detectó papel en el alimentador (ADF). Coloca la hoja en la cama plana o carga el alimentador e intenta de nuevo.';
  }
  if (upper.includes('0X80210006') || upper.includes('BUSY')) {
    return 'El escáner está ocupado por otra aplicación (como HP Smart, Epson Scan o Escáner de Windows). Ciérrala e intenta de nuevo.';
  }
  if (upper.includes('0X80210005') || upper.includes('OFFLINE')) {
    return 'La impresora/escáner figura desconectada o apagada en Windows. Revisa el cable USB o la conexión Wi-Fi.';
  }
  if (upper.includes('0X80210002') || upper.includes('PAPER_JAM')) {
    return 'El escáner reportó un atasco de papel. Libera la bandeja y vuelve a intentar.';
  }
  if (upper.includes('0X80210007') || upper.includes('WARMING')) {
    return 'El escáner se está calentando o iniciando. Espera unos segundos y reintenta.';
  }
  if (upper.includes('0X8021000A') || upper.includes('COVER_OPEN')) {
    return 'La tapa del escáner está abierta. Ciérrala antes de escanear.';
  }
  if (upper.includes('0X80210015') || upper.includes('0X8021000D')) {
    return 'Windows WIA no encontró un escáner activo para esa impresora. Usa "Asistente WIA de Windows" o verifica que instalaste el controlador completo de escáner (no solo el de impresión).';
  }
  if (upper.includes('0X80070005')) {
    return 'Windows bloqueó el acceso al servicio de escáner (WIA). Verifica permisos o abre el Asistente WIA de Windows.';
  }
  return msg || 'No se pudo completar la comunicación con el escáner en Windows.';
}

function resolvePowerShellPath(prefer32Bit = false) {
  if (prefer32Bit) {
    const sysRoot = process.env.SystemRoot || 'C:\\Windows';
    return path.join(sysRoot, 'SysWOW64', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  }
  return 'powershell.exe';
}

function runWindowsPowerShell(script, envVars = {}, timeoutMs = 18000, prefer32Bit = false, allowUiDialog = false) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') {
      reject(new Error('La conexión directa con impresoras/escáneres físicos solo está disponible en Windows.'));
      return;
    }
    const psExe = resolvePowerShellPath(prefer32Bit);
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    const args = allowUiDialog
      ? ['-NoProfile', '-NonInteractive', '-STA', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded]
      : ['-NoProfile', '-NonInteractive', '-STA', '-EncodedCommand', encoded];
    execFile(
      psExe,
      args,
      {
        windowsHide: !allowUiDialog,
        timeout: timeoutMs,
        maxBuffer: 10 * 1024 * 1024,
        env: { ...process.env, ...envVars },
      },
      (error, stdout, stderr) => {
        if (error) {
          const detail = (stderr || stdout || error.message || '').trim();
          reject(new Error(translateWiaError(detail)));
          return;
        }
        resolve(extractMarkedJson(stdout));
      }
    );
  });
}

function getSafeWiaProp(scriptVarName, propNameLiteral) {
  return `$(try { (${scriptVarName}.Properties | Where-Object { $_.Name -eq '${propNameLiteral}' } | Select-Object -First 1).Value } catch { '' })`;
}

function requestHttpBuffer(urlString, { method = 'GET', headers = {}, body = null, timeoutMs = 1500 } = {}) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(urlString);
    } catch (err) {
      reject(err);
      return;
    }
    const isHttps = parsed.protocol === 'https:';
    const mod = isHttps ? require('node:https') : require('node:http');
    const req = mod.request(
      parsed,
      {
        method,
        headers,
        timeout: timeoutMs,
        rejectUnauthorized: false,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode || 0,
            headers: res.headers || {},
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Tiempo de espera agotado consultando escáner de red eSCL.'));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function discoverEsclScanners(printerHosts = []) {
  const uniqueHosts = Array.from(
    new Set(
      printerHosts
        .map((h) => String(h || '').trim())
        .filter((h) => h && h !== '127.0.0.1' && h !== 'localhost' && !h.toLowerCase().startsWith('usb'))
    )
  ).slice(0, 6);

  if (uniqueHosts.length === 0) return [];
  const found = [];

  await Promise.all(
    uniqueHosts.map(async (host) => {
      const candidateBases = [
        `http://${host}/eSCL`,
        `http://${host}:8080/eSCL`,
        `https://${host}/eSCL`,
      ];
      for (const base of candidateBases) {
        try {
          const resp = await requestHttpBuffer(`${base}/ScannerCapabilities`, { timeoutMs: 950 });
          if (resp.statusCode >= 200 && resp.statusCode < 300) {
            const xml = resp.body.toString('utf8');
            if (xml.includes('ScannerCapabilities') || xml.includes('MakeAndModel')) {
              const mMatch = xml.match(/<(?:[a-zA-Z0-9_-]+:)?MakeAndModel>([^<]+)<\/(?:[a-zA-Z0-9_-]+:)?MakeAndModel>/i);
              const name = mMatch?.[1]?.trim() || `Escáner de red (${host})`;
              found.push({
                id: `escl::${base}`,
                name,
                manufacturer: 'eSCL / AirScan (Red)',
                port: host,
                driverType: 'escl',
              });
              break;
            }
          }
        } catch {
          // Try next protocol/port
        }
      }
    })
  );

  return found;
}

async function listWiaScanners() {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      supported: false,
      devices: [],
      installedPrinters: [],
      enginesChecked: [],
      message: 'El puente nativo de escáneres físicos solo se ejecuta en Windows.',
    };
  }

  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$stisvc = (Get-Service -Name 'stisvc' -ErrorAction SilentlyContinue).Status

$wiaList = @()
try {
  $dm = New-Object -ComObject WIA.DeviceManager
  if ($null -ne $dm) {
    foreach ($d in $dm.DeviceInfos) {
      $dtype = [int]$d.Type
      $name = ${getSafeWiaProp('$d', 'Name')}
      $mfg = ${getSafeWiaProp('$d', 'Manufacturer')}
      $desc = ${getSafeWiaProp('$d', 'Description')}
      $port = ${getSafeWiaProp('$d', 'Port')}
      if ($dtype -eq 1 -or $dtype -eq 0 -or ($name -match 'Scan|MFP|All-in-One|EcoTank|DeskJet|OfficeJet|PIXMA|Brother|Epson|Canon|HP')) {
        $wiaList += [PSCustomObject]@{
          id = [string]$d.DeviceID
          name = $(if ($name) { [string]$name } elseif ($desc) { [string]$desc } else { 'Escáner WIA' })
          manufacturer = [string]$mfg
          description = [string]$desc
          port = [string]$port
          driverType = 'wia'
        }
      }
    }
  }
} catch { }

$winrtList = @()
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $asTaskMethod = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.IsGenericMethod -and $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  }) | Select-Object -First 1
  if ($null -ne $asTaskMethod) {
    [Windows.Devices.Enumeration.DeviceInformation, Windows.Devices.Enumeration, ContentType=WindowsRuntime] | Out-Null
    [Windows.Devices.Scanners.ImageScanner, Windows.Devices.Scanners, ContentType=WindowsRuntime] | Out-Null
    $selector = [Windows.Devices.Scanners.ImageScanner]::GetDeviceSelector()
    $op = [Windows.Devices.Enumeration.DeviceInformation]::FindAllAsync($selector)
    $t = $asTaskMethod.MakeGenericMethod([Windows.Devices.Enumeration.DeviceInformationCollection]).Invoke($null, @($op))
    $t.Wait(6000) | Out-Null
    if ($t.IsCompleted -and -not $t.IsFaulted -and $null -ne $t.Result) {
      foreach ($devInfo in $t.Result) {
        $winrtList += [PSCustomObject]@{
          id = ('winrt::' + [string]$devInfo.Id)
          name = $(if ($devInfo.Name) { [string]$devInfo.Name } else { 'Escáner Windows (WSD/eSCL)' })
          manufacturer = 'Windows ImageScanner (WSD/eSCL)'
          description = [string]$devInfo.Id
          port = $(if ($devInfo.IsEnabled) { 'Activo' } else { 'Disponible' })
          driverType = 'winrt'
        }
      }
    }
  }
} catch { }

$printers = @()
$printerHosts = @()
try {
  $pObjs = @(Get-Printer)
  $printers = @($pObjs | Select-Object -ExpandProperty Name | ForEach-Object { [string]$_ })
  $ports = @(Get-PrinterPort)
  foreach ($pt in $ports) {
    if ($pt.PrinterHostAddress) { $printerHosts += [string]$pt.PrinterHostAddress }
    if ($pt.Name -match '(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})') { $printerHosts += [string]$Matches[1] }
  }
} catch { }

$pnpScanners = @()
try {
  $pnpScanners = @(Get-CimInstance Win32_PnPEntity -Filter "PNPClass='Image' OR PNPClass='Camera'" | Select-Object -ExpandProperty Name | ForEach-Object { [string]$_ })
} catch { }

$out = [PSCustomObject]@{
  wiaServiceStatus = $(if ($stisvc) { [string]$stisvc } else { 'Unknown' })
  wiaDevices = @($wiaList)
  winrtDevices = @($winrtList)
  installedPrinters = @($printers)
  printerHosts = @($printerHosts)
  imagingDevices = @($pnpScanners)
}
Write-Output '__PRINTAPP_JSON_START__'
Write-Output ($out | ConvertTo-Json -Compress -Depth 4)
Write-Output '__PRINTAPP_JSON_END__'
`;

  try {
    const raw = await runWindowsPowerShell(psScript, {}, 18000, false);
    const parsed = JSON.parse(raw || '{}');
    const enginesChecked = ['WIA 64-bit', 'WinRT (WSD/eSCL)'];

    const normalizeList = (rawArr, fallbackDriver) => {
      const arr = Array.isArray(rawArr) ? rawArr : rawArr ? [rawArr] : [];
      return arr
        .filter((d) => d && d.id)
        .map((d) => ({
          id: String(d.id),
          name: String(d.name || d.description || 'Escáner'),
          manufacturer: d.manufacturer ? String(d.manufacturer) : undefined,
          description: d.description ? String(d.description) : undefined,
          port: d.port ? String(d.port) : undefined,
          driverType: d.driverType || fallbackDriver,
        }));
    };

    const wiaDevices = normalizeList(parsed.wiaDevices, 'wia');
    const winrtDevices = normalizeList(parsed.winrtDevices, 'winrt');

    // Probe 32-bit SysWOW64 COM WIA if 64-bit WIA found nothing
    let wia32Devices = [];
    if (wiaDevices.length === 0) {
      const wow64Exe = resolvePowerShellPath(true);
      const hasWow64 = await fs.access(wow64Exe).then(() => true).catch(() => false);
      if (hasWow64) {
        enginesChecked.push('WIA 32-bit');
        const ps32Script = `
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$dm = New-Object -ComObject WIA.DeviceManager
$list = @()
if ($null -ne $dm) {
  foreach ($d in $dm.DeviceInfos) {
    $name = ${getSafeWiaProp('$d', 'Name')}
    $mfg = ${getSafeWiaProp('$d', 'Manufacturer')}
    $desc = ${getSafeWiaProp('$d', 'Description')}
    $port = ${getSafeWiaProp('$d', 'Port')}
    $list += [PSCustomObject]@{
      id = ('wia32::' + [string]$d.DeviceID)
      name = $(if ($name) { [string]$name } elseif ($desc) { [string]$desc } else { 'Escáner WIA 32-bit' })
      manufacturer = $(if ($mfg) { [string]$mfg } else { 'Controlador WIA x86' })
      description = [string]$desc
      port = [string]$port
      driverType = 'wia32'
    }
  }
}
Write-Output '__PRINTAPP_JSON_START__'
Write-Output (@($list) | ConvertTo-Json -Compress -Depth 3)
Write-Output '__PRINTAPP_JSON_END__'
`;
        try {
          const raw32 = await runWindowsPowerShell(ps32Script, {}, 10000, true);
          const parsed32 = JSON.parse(raw32 || '[]');
          wia32Devices = normalizeList(parsed32, 'wia32');
        } catch {
          // Non-fatal
        }
      }
    }

    // Probe LAN/Wi-Fi eSCL scanners from installed printer ports
    const printerHosts = Array.isArray(parsed.printerHosts) ? parsed.printerHosts : [];
    let esclDevices = [];
    if (printerHosts.length > 0) {
      enginesChecked.push('eSCL LAN');
      esclDevices = await discoverEsclScanners(printerHosts);
    }

    // Merge deduplicated by normalized name + driver priority
    const mergedDevices = [...wiaDevices, ...wia32Devices, ...winrtDevices, ...esclDevices];
    const installedPrinters = Array.isArray(parsed.installedPrinters)
      ? parsed.installedPrinters.map(String).filter(Boolean)
      : [];
    const imagingDevices = Array.isArray(parsed.imagingDevices)
      ? parsed.imagingDevices.map(String).filter(Boolean)
      : [];
    const wiaServiceStatus = parsed.wiaServiceStatus ? String(parsed.wiaServiceStatus) : 'Unknown';

    let message;
    if (mergedDevices.length === 0) {
      if (wiaServiceStatus === 'Stopped') {
        message = 'El servicio WIA de Windows (stisvc) está detenido. Inicia "Adquisición de imágenes de Windows (WIA)" o usa el Asistente WIA / Escáner de Windows.';
      } else if (installedPrinters.length > 0) {
        message = `Windows detecta tus impresoras (${installedPrinters.slice(0, 3).join(', ')}), pero solo con driver de impresión (sin módulo WIA/WSD activo). Puedes usar "Asistente WIA", "App Escáner de Windows", o vincular tu carpeta de escaneos.`;
      } else {
        message = 'No se detectaron escáneres activos por WIA, WinRT ni eSCL. Verifica cable/Wi-Fi, o usa el Escáner de Windows + Ctrl+V.';
      }
    }

    return {
      ok: true,
      supported: true,
      devices: mergedDevices,
      installedPrinters,
      imagingDevices,
      wiaServiceStatus,
      enginesChecked,
      message,
    };
  } catch (error) {
    return {
      ok: false,
      supported: true,
      devices: [],
      installedPrinters: [],
      imagingDevices: [],
      enginesChecked: ['WIA 64-bit'],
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
      message: 'La verificación física solo está disponible en Windows.',
    };
  }
  const safeId = typeof deviceId === 'string' ? deviceId.trim().slice(0, 420) : '';
  if (!safeId) {
    return {
      ok: false,
      connected: false,
      supported: true,
      message: 'Selecciona primero un escáner o impresora multifunción.',
    };
  }

  if (safeId.startsWith('escl::')) {
    const base = safeId.slice(6);
    try {
      const resp = await requestHttpBuffer(`${base}/ScannerStatus`, { timeoutMs: 2500 });
      const xml = resp.body.toString('utf8');
      const stateMatch = xml.match(/<(?:[a-zA-Z0-9_-]+:)?State>([^<]+)<\/(?:[a-zA-Z0-9_-]+:)?State>/i);
      const state = stateMatch?.[1]?.trim() || 'Idle';
      return {
        ok: true,
        connected: resp.statusCode >= 200 && resp.statusCode < 300,
        supported: true,
        deviceName: base,
        hasFeeder: xml.includes('Adf'),
        message: `Escáner de red eSCL en línea (estado: ${state}).`,
      };
    } catch {
      return {
        ok: false,
        connected: false,
        supported: true,
        message: 'No se pudo contactar al escáner eSCL en la red local.',
      };
    }
  }

  if (safeId.startsWith('winrt::')) {
    const rawId = safeId.slice(7);
    const psWinRt = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskMethod = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.IsGenericMethod -and $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
}) | Select-Object -First 1
[Windows.Devices.Scanners.ImageScanner, Windows.Devices.Scanners, ContentType=WindowsRuntime] | Out-Null
$op = [Windows.Devices.Scanners.ImageScanner]::FromIdAsync($env:PRINTAPP_SCAN_DEVICE_ID)
$t = $asTaskMethod.MakeGenericMethod([Windows.Devices.Scanners.ImageScanner]).Invoke($null, @($op))
$t.Wait(8000) | Out-Null
$sc = $t.Result
if ($null -eq $sc) { throw 'El escáner WSD/WinRT no respondió.' }
$hasFeeder = $sc.IsScanSourceSupported([Windows.Devices.Scanners.ImageScannerScanSource]::Feeder)
$out = [PSCustomObject]@{ connected = $true; hasFeeder = [bool]$hasFeeder }
Write-Output '__PRINTAPP_JSON_START__'
Write-Output ($out | ConvertTo-Json -Compress)
Write-Output '__PRINTAPP_JSON_END__'
`;
    try {
      const raw = await runWindowsPowerShell(psWinRt, { PRINTAPP_SCAN_DEVICE_ID: rawId }, 12000, false);
      const parsed = JSON.parse(raw || '{}');
      return {
        ok: true,
        connected: Boolean(parsed.connected),
        supported: true,
        hasFeeder: Boolean(parsed.hasFeeder),
        message: 'Conexión Windows ImageScanner (WSD/eSCL) verificada y lista.',
      };
    } catch (error) {
      return {
        ok: false,
        connected: false,
        supported: true,
        message: error instanceof Error ? translateWiaError(error.message) : 'No respondió el escáner WinRT.',
      };
    }
  }

  const use32 = safeId.startsWith('wia32::');
  const wiaId = use32 ? safeId.slice(7) : safeId;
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
$out = [PSCustomObject]@{
  connected = $true
  deviceName = $(if ($name) { [string]$name } else { 'Escáner WIA' })
  itemsCount = $itemsCount
  hasFeeder = [bool]$hasFeeder
}
Write-Output '__PRINTAPP_JSON_START__'
Write-Output ($out | ConvertTo-Json -Compress)
Write-Output '__PRINTAPP_JSON_END__'
`;
  try {
    const raw = await runWindowsPowerShell(psScript, { PRINTAPP_SCAN_DEVICE_ID: wiaId }, 18000, use32);
    const parsed = JSON.parse(raw || '{}');
    return {
      ok: true,
      connected: Boolean(parsed.connected),
      supported: true,
      deviceName: parsed.deviceName || undefined,
      itemsCount: Number(parsed.itemsCount) || 1,
      hasFeeder: Boolean(parsed.hasFeeder),
      message: 'Conexión verificada: el escáner está conectado y listo para digitalizar.',
    };
  } catch (error) {
    return {
      ok: false,
      connected: false,
      supported: true,
      message: error instanceof Error
        ? translateWiaError(error.message)
        : 'No se pudo verificar la conexión con la impresora/escáner.',
    };
  }
}

async function acquireEsclScan(baseUrl, { dpi, colorMode, paperSource }) {
  let maxW = 2480;
  let maxH = 3500;
  let docFormat = 'image/jpeg';
  try {
    const capResp = await requestHttpBuffer(`${baseUrl}/ScannerCapabilities`, { timeoutMs: 2500 });
    if (capResp.statusCode >= 200 && capResp.statusCode < 300) {
      const capXml = capResp.body.toString('utf8');
      const wMatch = capXml.match(/<(?:[a-zA-Z0-9_-]+:)?MaxWidth>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?MaxWidth>/i);
      const hMatch = capXml.match(/<(?:[a-zA-Z0-9_-]+:)?MaxHeight>(\d+)<\/(?:[a-zA-Z0-9_-]+:)?MaxHeight>/i);
      if (wMatch) maxW = Math.max(600, Math.min(2550, Number(wMatch[1])));
      if (hMatch) maxH = Math.max(800, Math.min(3508, Number(hMatch[1])));
      if (!capXml.includes('image/jpeg') && capXml.includes('image/png')) {
        docFormat = 'image/png';
      }
    }
  } catch {
    // Use safe A4 defaults
  }

  const inputSource = paperSource === 'feeder' ? 'Feeder' : 'Platen';
  const colorStr =
    colorMode === 'grayscale' ? 'Grayscale8' : colorMode === 'bw' ? 'BlackAndWhite1' : 'RGB24';

  const buildXml = (withRegion) => `<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm" xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03">
  <pwg:Version>2.0</pwg:Version>
  ${withRegion ? `<pwg:ScanRegions>
    <pwg:ScanRegion>
      <pwg:Height>${maxH}</pwg:Height>
      <pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits>
      <pwg:Width>${maxW}</pwg:Width>
      <pwg:XOffset>0</pwg:XOffset>
      <pwg:YOffset>0</pwg:YOffset>
    </pwg:ScanRegion>
  </pwg:ScanRegions>` : ''}
  <pwg:InputSource>${inputSource}</pwg:InputSource>
  <scan:ColorMode>${colorStr}</scan:ColorMode>
  <scan:XResolution>${dpi}</scan:XResolution>
  <scan:YResolution>${dpi}</scan:YResolution>
  <pwg:DocumentFormat>${docFormat}</pwg:DocumentFormat>
</scan:ScanSettings>`;

  let jobResp = await requestHttpBuffer(`${baseUrl}/ScanJobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8' },
    body: Buffer.from(buildXml(true), 'utf8'),
    timeoutMs: 25000,
  });

  if (jobResp.statusCode === 400 || jobResp.statusCode === 409) {
    jobResp = await requestHttpBuffer(`${baseUrl}/ScanJobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body: Buffer.from(buildXml(false), 'utf8'),
      timeoutMs: 25000,
    });
  }

  if (jobResp.statusCode < 200 || jobResp.statusCode >= 300) {
    throw new Error(`El escáner de red eSCL rechazó el trabajo (HTTP ${jobResp.statusCode}).`);
  }
  const locationHeader = jobResp.headers.location || jobResp.headers.Location;
  if (!locationHeader) {
    throw new Error('El escáner eSCL no devolvió URL de descarga.');
  }
  const jobUrl = new URL(String(locationHeader), baseUrl).toString();

  let docResp = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    docResp = await requestHttpBuffer(`${jobUrl}/NextDocument`, { timeoutMs: 90000 });
    if (docResp.statusCode === 503) {
      await new Promise((r) => setTimeout(r, 850));
      continue;
    }
    break;
  }

  if (!docResp || docResp.statusCode < 200 || docResp.statusCode >= 300 || docResp.body.length < 256) {
    throw new Error(`No se recibió la imagen desde el escáner eSCL (HTTP ${docResp?.statusCode || 0}).`);
  }
  const contentType = String(docResp.headers['content-type'] || docFormat).split(';')[0].trim();
  const ext = contentType.includes('png') ? 'png' : 'jpg';
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return {
    ok: true,
    supported: true,
    bytes: new Uint8Array(docResp.body),
    mimeType: contentType.startsWith('image/') ? contentType : docFormat,
    fileName: `Escaneo_Red_${stamp}.${ext}`,
    deviceName: 'Escáner Red eSCL',
  };
}

async function acquireWiaScan(rawOptions = {}) {
  if (process.platform !== 'win32') {
    return {
      ok: false,
      supported: false,
      message: 'El escaneo directo de hardware requiere Print App en Windows.',
    };
  }
  const allowedDpis = [150, 200, 300, 600];
  const reqDpi = allowedDpis.includes(Number(rawOptions.dpi)) ? Number(rawOptions.dpi) : 300;
  const colorMode = ['color', 'grayscale', 'bw'].includes(rawOptions.colorMode)
    ? rawOptions.colorMode
    : 'color';
  const sourceMode = ['auto', 'silent', 'dialog'].includes(rawOptions.sourceMode)
    ? rawOptions.sourceMode
    : 'auto';
  const paperSource = ['auto', 'flatbed', 'feeder'].includes(rawOptions.paperSource)
    ? rawOptions.paperSource
    : 'auto';
  const rawDeviceId = typeof rawOptions.deviceId === 'string' ? rawOptions.deviceId.trim().slice(0, 420) : '';

  let priorEngineError = null;

  if (sourceMode !== 'dialog' && rawDeviceId.startsWith('escl::')) {
    try {
      return await acquireEsclScan(rawDeviceId.slice(6), { dpi: reqDpi, colorMode, paperSource });
    } catch (error) {
      priorEngineError = error instanceof Error ? error.message : 'Fallo escaneo eSCL de red.';
      if (sourceMode === 'silent') {
        return {
          ok: false,
          supported: true,
          message: priorEngineError,
        };
      }
    }
  }

  const scanDir = path.join(os.tmpdir(), 'PrintApp', 'scans');
  await fs.mkdir(scanDir, { recursive: true });
  const stampId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const outPath = path.join(scanDir, `scan-${stampId}.png`);
  const rawBasePath = path.join(scanDir, `scan-raw-${stampId}`);
  const winrtSubDir = path.join(scanDir, `winrt-${stampId}`);

  if (sourceMode !== 'dialog' && rawDeviceId.startsWith('winrt::')) {
    await fs.mkdir(winrtSubDir, { recursive: true });
    const winrtScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing

$asTaskOp = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.IsGenericMethod -and $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
}) | Select-Object -First 1

$asTaskProg = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.IsGenericMethod -and $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperationWithProgress\`2'
}) | Select-Object -First 1

function Await-Op($op, $resultType) {
  $task = $asTaskOp.MakeGenericMethod($resultType).Invoke($null, @($op))
  $task.Wait(15000) | Out-Null
  return $task.Result
}

function Await-OpProg($op, $resultType, $progType) {
  $task = $asTaskProg.MakeGenericMethod($resultType, $progType).Invoke($null, @($op))
  $task.Wait(100000) | Out-Null
  return $task.Result
}

[Windows.Devices.Scanners.ImageScanner, Windows.Devices.Scanners, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.StorageFolder, Windows.Storage, ContentType=WindowsRuntime] | Out-Null

$sc = Await-Op ([Windows.Devices.Scanners.ImageScanner]::FromIdAsync($env:PRINTAPP_SCAN_DEVICE_ID)) ([Windows.Devices.Scanners.ImageScanner])
if ($null -eq $sc) { throw 'No se pudo conectar al escáner WSD/WinRT de Windows.' }
$folder = Await-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($env:PRINTAPP_WINRT_DIR)) ([Windows.Storage.StorageFolder])

$src = [Windows.Devices.Scanners.ImageScannerScanSource]::AutoConfigured
if ($env:PRINTAPP_SCAN_BED -eq 'feeder' -and $sc.IsScanSourceSupported([Windows.Devices.Scanners.ImageScannerScanSource]::Feeder)) {
  $src = [Windows.Devices.Scanners.ImageScannerScanSource]::Feeder
} elseif ($sc.IsScanSourceSupported([Windows.Devices.Scanners.ImageScannerScanSource]::Flatbed)) {
  $src = [Windows.Devices.Scanners.ImageScannerScanSource]::Flatbed
}

function Apply-WinRtConfig($cfg, $colorMode, $dpiVal) {
  if ($null -eq $cfg) { return }
  try {
    $png = [Windows.Devices.Scanners.ImageScannerFormat]::Png
    $jpg = [Windows.Devices.Scanners.ImageScannerFormat]::Jpeg
    $dib = [Windows.Devices.Scanners.ImageScannerFormat]::DeviceIndependentBitmap
    if ($cfg.IsFormatSupported($png)) { $cfg.Format = $png }
    elseif ($cfg.IsFormatSupported($jpg)) { $cfg.Format = $jpg }
    elseif ($cfg.IsFormatSupported($dib)) { $cfg.Format = $dib }
  } catch { }
  try {
    $cm = [Windows.Devices.Scanners.ImageScannerColorMode]::Color
    if ($colorMode -eq 'grayscale') { $cm = [Windows.Devices.Scanners.ImageScannerColorMode]::Grayscale }
    elseif ($colorMode -eq 'bw') { $cm = [Windows.Devices.Scanners.ImageScannerColorMode]::Monochrome }
    if ($cfg.IsColorModeSupported($cm)) { $cfg.ColorMode = $cm }
  } catch { }
  try {
    $res = New-Object Windows.Devices.Scanners.ImageScannerResolution
    $res.DpiX = [single]$dpiVal
    $res.DpiY = [single]$dpiVal
    $cfg.DesiredResolution = $res
  } catch { }
}

if ($src -eq [Windows.Devices.Scanners.ImageScannerScanSource]::Flatbed) {
  Apply-WinRtConfig $sc.FlatbedConfiguration $env:PRINTAPP_SCAN_COLOR ([int]$env:PRINTAPP_SCAN_DPI)
} elseif ($src -eq [Windows.Devices.Scanners.ImageScannerScanSource]::Feeder) {
  Apply-WinRtConfig $sc.FeederConfiguration $env:PRINTAPP_SCAN_COLOR ([int]$env:PRINTAPP_SCAN_DPI)
}

$scanRes = $null
try {
  $scanRes = Await-OpProg ($sc.ScanFilesToFolderAsync($src, $folder)) ([Windows.Devices.Scanners.ImageScannerScanResult]) ([System.UInt32])
} catch {
  if ($src -ne [Windows.Devices.Scanners.ImageScannerScanSource]::AutoConfigured) {
    $scanRes = Await-OpProg ($sc.ScanFilesToFolderAsync([Windows.Devices.Scanners.ImageScannerScanSource]::AutoConfigured, $folder)) ([Windows.Devices.Scanners.ImageScannerScanResult]) ([System.UInt32])
  } else {
    throw
  }
}

$firstFile = $null
if ($null -ne $scanRes -and $scanRes.ScannedFiles.Count -gt 0) {
  $firstFile = $scanRes.ScannedFiles[0].Path
}
if (-not $firstFile -or -not (Test-Path $firstFile)) {
  $fallbackFile = Get-ChildItem -Path $env:PRINTAPP_WINRT_DIR -File | Select-Object -First 1
  if ($null -ne $fallbackFile) { $firstFile = $fallbackFile.FullName }
}
if (-not $firstFile -or -not (Test-Path $firstFile)) {
  throw 'El escáner WinRT terminó pero no entregó ninguna imagen.'
}

$bmp = [System.Drawing.Image]::FromFile($firstFile)
try {
  $bmp.Save($env:PRINTAPP_SCAN_OUT, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $bmp.Dispose()
}
Write-Output '__PRINTAPP_JSON_START__'
Write-Output '{"canceled":false,"deviceName":"Escáner Windows (WSD/Wi-Fi)","method":"winrt"}'
Write-Output '__PRINTAPP_JSON_END__'
`;
    try {
      const raw = await runWindowsPowerShell(
        winrtScript,
        {
          PRINTAPP_SCAN_DEVICE_ID: rawDeviceId.slice(7),
          PRINTAPP_SCAN_BED: paperSource,
          PRINTAPP_SCAN_COLOR: colorMode,
          PRINTAPP_SCAN_DPI: String(reqDpi),
          PRINTAPP_WINRT_DIR: winrtSubDir,
          PRINTAPP_SCAN_OUT: outPath,
        },
        115000,
        false,
        false
      );
      const meta = JSON.parse(raw || '{}');
      const bytes = await fs.readFile(outPath);
      if (bytes && bytes.length >= 256) {
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        return {
          ok: true,
          supported: true,
          bytes: new Uint8Array(bytes),
          mimeType: 'image/png',
          fileName: `Escaneo_${stamp}.png`,
          deviceName: meta.deviceName || 'Escáner Windows (WSD/Wi-Fi)',
        };
      }
    } catch (error) {
      priorEngineError = error instanceof Error ? translateWiaError(error.message) : 'Fallo escaneo WinRT.';
      if (sourceMode === 'silent') {
        return {
          ok: false,
          supported: true,
          message: priorEngineError,
        };
      }
      // Fall through to visible WIA dialog below if sourceMode === 'auto'
    } finally {
      fs.rm(winrtSubDir, { recursive: true, force: true }).catch(() => undefined);
      fs.unlink(outPath).catch(() => undefined);
    }
  }

  const use32BitWia = rawDeviceId.startsWith('wia32::');
  const safeDeviceId = use32BitWia
    ? rawDeviceId.slice(7)
    : rawDeviceId.startsWith('winrt::') || rawDeviceId.startsWith('escl::')
      ? ''
      : rawDeviceId;

  const psScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing

$targetId = $env:PRINTAPP_SCAN_DEVICE_ID
$dpi = [int]$env:PRINTAPP_SCAN_DPI
$colorMode = $env:PRINTAPP_SCAN_COLOR
$sourceMode = $env:PRINTAPP_SCAN_MODE
$paperSource = $env:PRINTAPP_SCAN_BED
$outFile = $env:PRINTAPP_SCAN_OUT
$rawBase = $env:PRINTAPP_SCAN_RAWBASE

$intent = 1
if ($colorMode -eq 'grayscale') { $intent = 2 }
elseif ($colorMode -eq 'bw') { $intent = 4 }

function Get-TransferItem($dev, $bedPref) {
  $candidates = @()
  foreach ($it in $dev.Items) {
    $candidates += $it
    try {
      if ($it.Items.Count -gt 0) {
        foreach ($sub in $it.Items) { $candidates += $sub }
      }
    } catch { }
  }
  if ($candidates.Count -eq 0) { return $null }
  foreach ($c in $candidates) {
    $iname = ''
    try { $iname = [string](($c.Properties | Where-Object { $_.PropertyID -eq 4098 -or $_.Name -eq 'Item Name' } | Select-Object -First 1).Value) } catch { }
    if ($bedPref -eq 'feeder' -and $iname -match 'Feeder|ADF|Alimentador|Sheet') { return $c }
    if ($bedPref -ne 'feeder' -and $iname -match 'Flatbed|Plana|Bed|Glass|Cama') { return $c }
  }
  foreach ($c in $candidates) {
    $subCount = 0
    try { $subCount = [int]$c.Items.Count } catch { }
    if ($subCount -eq 0) { return $c }
  }
  return $candidates[0]
}

function Set-NearestDpi($prop, $desired) {
  try {
    if ($prop.IsReadOnly) { return }
    if ($prop.SubType -eq 2) {
      $best = $null
      $bestDiff = 999999
      foreach ($v in $prop.SubTypeValues) {
        $iv = [int]$v
        $diff = [Math]::Abs($iv - $desired)
        if ($diff -lt $bestDiff) { $bestDiff = $diff; $best = $iv }
      }
      if ($null -ne $best) { $prop.Value = $best; return }
    } elseif ($prop.SubType -eq 1) {
      $clamped = [Math]::Max([int]$prop.SubTypeMin, [Math]::Min([int]$prop.SubTypeMax, $desired))
      $prop.Value = $clamped
      return
    }
    $prop.Value = $desired
  } catch { }
}

function Try-SilentAcquire($targetId, $dpi, $intent, $bedPref) {
  $dm = New-Object -ComObject WIA.DeviceManager
  $info = $null
  foreach ($d in $dm.DeviceInfos) {
    if ([string]::IsNullOrEmpty($targetId) -or [string]$d.DeviceID -eq $targetId) {
      if ($d.Type -eq 1 -or $d.Type -eq 0 -or -not [string]::IsNullOrEmpty($targetId)) {
        $info = $d
        break
      }
    }
  }
  if ($null -eq $info) {
    throw 'NO_WIA_DEVICE_FOUND'
  }
  $usedName = $(try { ($info.Properties | Where-Object { $_.Name -eq 'Name' } | Select-Object -First 1).Value } catch { 'Escáner WIA' })
  $dev = $info.Connect()

  foreach ($dprop in $dev.Properties) {
    try {
      if ($dprop.PropertyID -eq 3088 -and -not $dprop.IsReadOnly) {
        if ($bedPref -eq 'feeder') { $dprop.Value = 1 }
        elseif ($bedPref -eq 'flatbed') { $dprop.Value = 2 }
        else {
          $caps = $(try { ($dev.Properties | Where-Object { $_.PropertyID -eq 3087 } | Select-Object -First 1).Value } catch { 0 })
          if (($caps -band 2) -ne 0) { $dprop.Value = 2 }
        }
      }
    } catch { }
  }

  $item = Get-TransferItem $dev $bedPref
  if ($null -eq $item) {
    throw 'El escáner conectado no expuso ninguna bandeja ni cama plana lista.'
  }

  foreach ($prop in $item.Properties) {
    try {
      if ($prop.PropertyID -eq 6146 -and -not $prop.IsReadOnly) { $prop.Value = $intent }
    } catch { }
  }
  foreach ($prop in $item.Properties) {
    if ($prop.PropertyID -eq 6147 -or $prop.PropertyID -eq 6148) {
      Set-NearestDpi $prop $dpi
    }
  }

  $img = $null
  $formatsToTry = @(
    $null,
    '{B96B3CAB-0728-11D3-9D7B-0000F81EF32E}',
    '{B96B3CAF-0728-11D3-9D7B-0000F81EF32E}',
    '{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}'
  )
  $lastTransferErr = $null
  foreach ($fmt in $formatsToTry) {
    try {
      if ($null -eq $fmt) { $img = $item.Transfer() }
      else { $img = $item.Transfer($fmt) }
      if ($null -ne $img) { break }
    } catch {
      $lastTransferErr = $_.Exception.Message
    }
  }
  if ($null -eq $img) {
    if ($lastTransferErr) { throw $lastTransferErr }
    throw 'El controlador WIA no pudo transferir la imagen.'
  }
  return @{ image = $img; deviceName = $usedName }
}

$script:dlgLastErr = $null
function Try-DialogAcquire($intent) {
  $dlg = New-Object -ComObject WIA.CommonDialog
  $anyFormat = '{00000000-0000-0000-0000-000000000000}'
  try {
    $img = $dlg.ShowAcquireImage(0, $intent, 65536, $anyFormat, $false, $false, $false)
    if ($null -ne $img) { return $img }
  } catch {
    $script:dlgLastErr = $_.Exception.Message
  }
  try {
    $img2 = $dlg.ShowAcquireImage(0, 0, 65536, $anyFormat, $true, $false, $false)
    if ($null -ne $img2) { return $img2 }
  } catch {
    if (-not $script:dlgLastErr) { $script:dlgLastErr = $_.Exception.Message }
  }
  return $null
}

$img = $null
$usedName = 'Escáner WIA'
$usedMethod = $sourceMode
$silentErr = $env:PRINTAPP_PRIOR_ERR

if ($sourceMode -eq 'dialog') {
  $img = Try-DialogAcquire $intent
  if ($null -eq $img) {
    if ($script:dlgLastErr) {
      throw $script:dlgLastErr
    }
    Write-Output '__PRINTAPP_JSON_START__'
    Write-Output '{"canceled":true}'
    Write-Output '__PRINTAPP_JSON_END__'
    exit 0
  }
  $usedName = 'Asistente WIA de Windows'
} else {
  if ([string]::IsNullOrEmpty($silentErr)) {
    try {
      $res = Try-SilentAcquire $targetId $dpi $intent $paperSource
      $img = $res.image
      $usedName = $res.deviceName
    } catch {
      $silentErr = $_.Exception.Message
    }
  }

  if ($null -eq $img) {
    if ($sourceMode -eq 'silent') {
      throw $silentErr
    }
    $img = Try-DialogAcquire $intent
    if ($null -eq $img) {
      if ($silentErr -and $silentErr -ne 'NO_WIA_DEVICE_FOUND') {
        throw $silentErr
      }
      if ($script:dlgLastErr) {
        throw $script:dlgLastErr
      }
      Write-Output '__PRINTAPP_JSON_START__'
      Write-Output '{"canceled":true,"noWiaDialog":true}'
      Write-Output '__PRINTAPP_JSON_END__'
      exit 0
    }
    $usedName = 'Asistente WIA de Windows'
    $usedMethod = 'dialog-fallback'
  }
}

if ($null -eq $img) {
  throw 'El escáner no devolvió ninguna imagen.'
}

$ext = [string]$img.FileExtension
if ([string]::IsNullOrWhiteSpace($ext)) { $ext = 'bmp' }
$rawPath = "$rawBase.$ext"
if (Test-Path $rawPath) { Remove-Item -Force $rawPath -ErrorAction SilentlyContinue }
if (Test-Path $outFile) { Remove-Item -Force $outFile -ErrorAction SilentlyContinue }

$img.SaveFile($rawPath)

$converted = $false
try {
  $bitmap = [System.Drawing.Image]::FromFile($rawPath)
  try {
    $bitmap.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
    $converted = $true
  } finally {
    $bitmap.Dispose()
  }
} catch {
  $converted = $false
}

if (-not $converted) {
  Copy-Item -Path $rawPath -Destination $outFile -Force
}

if (Test-Path $rawPath) { Remove-Item -Force $rawPath -ErrorAction SilentlyContinue }

$outObj = [PSCustomObject]@{
  canceled = $false
  deviceName = [string]$usedName
  method = [string]$usedMethod
}
Write-Output '__PRINTAPP_JSON_START__'
Write-Output ($outObj | ConvertTo-Json -Compress)
Write-Output '__PRINTAPP_JSON_END__'
`;

  const needsUiDialog = sourceMode === 'dialog' || Boolean(priorEngineError) || !safeDeviceId;
  try {
    const raw = await runWindowsPowerShell(
      psScript,
      {
        PRINTAPP_SCAN_DEVICE_ID: safeDeviceId,
        PRINTAPP_SCAN_DPI: String(reqDpi),
        PRINTAPP_SCAN_COLOR: colorMode,
        PRINTAPP_SCAN_MODE: sourceMode,
        PRINTAPP_SCAN_BED: paperSource,
        PRINTAPP_SCAN_OUT: outPath,
        PRINTAPP_SCAN_RAWBASE: rawBasePath,
        PRINTAPP_PRIOR_ERR: priorEngineError || '',
      },
      115000,
      use32BitWia,
      needsUiDialog
    );
    const meta = JSON.parse(raw || '{}');
    if (meta.canceled) {
      if (meta.noWiaDialog && priorEngineError) {
        return {
          ok: false,
          supported: true,
          message: translateWiaError(priorEngineError),
        };
      }
      return {
        ok: false,
        supported: true,
        canceled: true,
        message: meta.noWiaDialog
          ? 'Windows no mostró el diálogo WIA para esta impresora. Usa "Abrir Escáner de Windows" o "Importar escaneo reciente".'
          : 'Escaneo cancelado por el usuario.',
      };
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
        ? translateWiaError(error.message)
        : 'No se pudo completar el escaneo desde la impresora.',
    };
  } finally {
    fs.unlink(outPath).catch(() => undefined);
    fs.readdir(scanDir)
      .then((files) =>
        Promise.all(
          files
            .filter((f) => f.startsWith(`scan-raw-${stampId}`))
            .map((f) => fs.unlink(path.join(scanDir, f)).catch(() => undefined))
        )
      )
      .catch(() => undefined);
  }
}

function getAllowedWindowsScanDirs() {
  if (process.platform !== 'win32') return [];
  const docs = app.getPath('documents');
  const pics = app.getPath('pictures');
  const desktop = app.getPath('desktop');
  return [
    path.join(docs, 'Scanned Documents'),
    path.join(docs, 'Documentos escaneados'),
    path.join(docs, 'Escaneos'),
    path.join(pics, 'Scanned Documents'),
    path.join(pics, 'Documentos escaneados'),
    path.join(pics, 'Escaneos'),
    path.join(pics, 'Scans'),
    pics,
    docs,
    desktop,
  ];
}

async function listWindowsRecentScans() {
  if (process.platform !== 'win32') {
    return { ok: false, files: [] };
  }
  const scanDirs = Array.from(new Set(getAllowedWindowsScanDirs()));
  const found = [];
  const seenPaths = new Set();
  const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const validExt = /\.(png|jpe?g|webp|bmp|tiff?|pdf)$/i;

  for (const dir of scanDirs) {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile() || !validExt.test(entry.name)) continue;
        const fullPath = path.join(dir, entry.name);
        if (seenPaths.has(fullPath)) continue;
        try {
          const stat = await fs.stat(fullPath);
          if (stat.size < 512 || stat.mtimeMs < cutoffMs) continue;
          seenPaths.add(fullPath);
          found.push({
            path: fullPath,
            name: entry.name,
            folderName: path.basename(dir),
            sizeBytes: stat.size,
            modifiedAt: stat.mtimeMs,
          });
        } catch {
          // Ignore locked files
        }
      }
    } catch {
      // Directory does not exist
    }
  }

  found.sort((a, b) => b.modifiedAt - a.modifiedAt);
  return { ok: true, files: found.slice(0, 12) };
}

async function readWindowsRecentScanFile(targetPath) {
  if (process.platform !== 'win32' || typeof targetPath !== 'string' || !targetPath.trim()) {
    return { ok: false, message: 'Archivo no válido.' };
  }
  const resolved = path.resolve(targetPath);
  const allowedRoots = [app.getPath('documents'), app.getPath('pictures'), app.getPath('desktop')].map((p) =>
    path.resolve(p).toLowerCase()
  );
  const normalizedTarget = resolved.toLowerCase();
  const isAllowed = allowedRoots.some((root) => normalizedTarget.startsWith(root + path.sep));
  if (!isAllowed) {
    return { ok: false, message: 'Ruta fuera de las carpetas permitidas de usuario.' };
  }
  try {
    const bytes = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const mimeType =
      ext === '.pdf'
        ? 'application/pdf'
        : ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.bmp'
              ? 'image/bmp'
              : 'image/jpeg';
    return {
      ok: true,
      fileName: path.basename(resolved),
      mimeType,
      bytes: new Uint8Array(bytes),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'No se pudo leer el archivo escaneado.',
    };
  }
}

async function launchWindowsNativeScannerApp() {
  if (process.platform !== 'win32') return { ok: false, launched: 'none' };
  const psCheck = `
$pkg = Get-AppxPackage -Name 'Microsoft.WindowsScan' -ErrorAction SilentlyContinue
if ($null -ne $pkg) { Write-Output 'APPX_FOUND' }
`;
  try {
    const res = await runWindowsPowerShell(psCheck, {}, 6000, false, false).catch(() => '');
    if (res.includes('APPX_FOUND')) {
      await shell.openExternal('ms-scanner:');
      return { ok: true, launched: 'ms-scanner' };
    }
  } catch {
    // Fallback below
  }
  const trySpawnExe = (exeName) =>
    new Promise((resolve) => {
      try {
        const child = execFile(exeName, [], { windowsHide: false });
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          resolve(ok);
        };
        child.once('error', () => done(false));
        setTimeout(() => done(true), 250);
      } catch {
        resolve(false);
      }
    });
  if (await trySpawnExe('wiaacmgr.exe')) {
    return { ok: true, launched: 'wiaacmgr' };
  }
  if (await trySpawnExe('wfs.exe')) {
    return { ok: true, launched: 'wfs' };
  }
  return { ok: false, launched: 'none' };
}

let scannerBridgeServer;
function startLocalScannerBridge() {
  if (process.platform !== 'win32') return;
  try {
    const bridgeApp = express();
    bridgeApp.disable('x-powered-by');
    bridgeApp.use(express.json({ limit: '1mb' }));
    bridgeApp.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
    bridgeApp.get('/health', (_req, res) => {
      res.json({ ok: true, desktop: true, platform: process.platform, version: app.getVersion() });
    });
    bridgeApp.get('/scanners', async (_req, res) => {
      res.json(await listWiaScanners());
    });
    bridgeApp.post('/check', async (req, res) => {
      res.json(await checkWiaScannerConnection(req.body?.deviceId));
    });
    bridgeApp.post('/scan', async (req, res) => {
      const result = await acquireWiaScan(req.body || {});
      res.json({
        ...result,
        bytesBase64: result.bytes ? Buffer.from(result.bytes).toString('base64') : undefined,
        bytes: undefined,
      });
    });
    bridgeApp.get('/recent-scans', async (_req, res) => {
      res.json(await listWindowsRecentScans());
    });
    bridgeApp.post('/read-scan-file', async (req, res) => {
      const result = await readWindowsRecentScanFile(req.body?.filePath);
      res.json({
        ...result,
        bytesBase64: result.bytes ? Buffer.from(result.bytes).toString('base64') : undefined,
        bytes: undefined,
      });
    });
    bridgeApp.post('/open-windows-scan', async (_req, res) => {
      res.json(await launchWindowsNativeScannerApp());
    });
    scannerBridgeServer = http.createServer(bridgeApp);
    scannerBridgeServer.on('error', () => {
      // Non-fatal if another instance already holds port 48921
    });
    scannerBridgeServer.listen(48921, '127.0.0.1');
  } catch {
    // Non-fatal
  }
}

ipcMain.handle('printapp:list-scanners', async () => listWiaScanners());
ipcMain.handle('printapp:check-scanner', async (_event, deviceId) => checkWiaScannerConnection(deviceId));
ipcMain.handle('printapp:scan-document', async (_event, options) => acquireWiaScan(options));
ipcMain.handle('printapp:open-windows-scan', async () => launchWindowsNativeScannerApp());
ipcMain.handle('printapp:list-recent-scans', async () => listWindowsRecentScans());
ipcMain.handle('printapp:read-recent-scan-file', async (_event, filePath) =>
  readWindowsRecentScanFile(filePath)
);

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      await loadUpdaterPrefs();
      await startLocalAppServer();
      startLocalScannerBridge();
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
}
app.on('before-quit', () => {
  if (localServer) localServer.close();
  if (scannerBridgeServer) scannerBridgeServer.close();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
