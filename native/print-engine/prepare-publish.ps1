$ErrorActionPreference = 'Stop'

$publishRoot = Join-Path $PSScriptRoot 'publish'
$targetDir = Join-Path $publishRoot 'runtimes/win-x64/native'
$targetDll = Join-Path $targetDir 'pdfium.dll'

if (-not (Test-Path $publishRoot)) { throw "No existe la carpeta de publicación: $publishRoot" }

# .NET puede aplanar los assets nativos de NuGet en la raíz de publish.
# PdfiumPrinter busca la DLL dentro de runtimes/win-x64/native.
$sourceDll = Get-ChildItem $publishRoot -Filter 'pdfium.dll' -File -Recurse |
    Where-Object { $_.FullName -ne $targetDll } |
    Select-Object -First 1

if (-not $sourceDll) {
    $nugetRoot = Join-Path $env:USERPROFILE '.nuget/packages'
    $packageDll = Join-Path $nugetRoot 'bblanchon.pdfiumv8.win32'
    if (Test-Path $packageDll) {
        $sourceDll = Get-ChildItem $packageDll -Filter 'pdfium.dll' -File -Recurse |
            Select-Object -First 1
    }
}

if (-not $sourceDll) {
    Write-Host 'Contenido publicado:'
    Get-ChildItem $publishRoot -Recurse | Select-Object -ExpandProperty FullName
    throw 'No se encontró pdfium.dll ni en publish ni en el paquete NuGet restaurado.'
}

New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
if ($sourceDll.FullName -ne $targetDll) { Copy-Item $sourceDll.FullName $targetDll -Force }
if (-not (Test-Path $targetDll)) { throw "No se pudo preparar PDFium: $targetDll" }
Write-Host "PDFium preparado: $targetDll"
