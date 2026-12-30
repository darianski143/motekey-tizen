# Builds and signs motekey. With -Tv it also installs and opens it on the TV.
#   powershell -ExecutionPolicy Bypass -File install.ps1 -CertProfile motekey -Tv 192.168.1.50
param([string]$Tv, [Parameter(Mandatory = $true)][string]$CertProfile, [string]$Studio = "C:\tizen-studio")

$ErrorActionPreference = "Stop"
$tizen = Join-Path $Studio "tools\ide\bin\tizen.bat"
$sdb = Join-Path $Studio "tools\sdb.exe"
$build = Join-Path $PSScriptRoot "build"
$wgt = Join-Path $build "motekey.wgt"

New-Item -ItemType Directory -Force $build | Out-Null
Get-ChildItem $build -Filter *.wgt | Remove-Item
# Signing writes files next to the sources, so work on a copy.
$stage = Join-Path $build "stage"
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
Copy-Item -Recurse (Join-Path $PSScriptRoot "app") $stage
& $tizen package -t wgt -s $CertProfile -o $build -- $stage
$made = Get-ChildItem $build -Filter *.wgt | Select-Object -First 1
if (-not $made) { throw "Packaging failed." }
if ($made.FullName -ne $wgt) { Rename-Item $made.FullName "motekey.wgt" }
Write-Host "Package: $wgt"
if (-not $Tv) { exit 0 }

& $sdb connect $Tv
$line = & $sdb devices | Select-String -SimpleMatch "${Tv}:" | Select-Object -First 1
if (-not $line) { throw "The TV did not connect. Is Developer Mode on, with this PC's IP address?" }
$device = ($line.ToString().Trim() -split "\s+")[-1]
& $tizen install-permit -t $device
& $tizen install -n $wgt -t $device
if ($LASTEXITCODE -ne 0) { throw "Install failed, see the message above." }
& $tizen run -p MotekeyTz0.App -t $device
