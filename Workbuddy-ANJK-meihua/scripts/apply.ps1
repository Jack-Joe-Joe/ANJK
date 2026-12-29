<#
.SYNOPSIS
  Workbuddy-ANJK-meihua — Windows 国内版一键安装（CDP 注入）
.PARAMETER Theme
  主题 id，默认 starry-night（星空）
.PARAMETER Port
  CDP 调试端口，默认 9224
.PARAMETER Exe
  显式指定 WorkBuddy-app.exe 或 WorkBuddy.exe 路径
.PARAMETER Watch
  保活秒数，默认 1800；0 表示不保活
#>
[CmdletBinding()]
param(
  [int]$Port = 9224,
  [string]$Theme = "starry-night",
  [string]$Exe,
  [int]$Watch = 1800
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
  $homeNode = Join-Path $env:USERPROFILE '.workbuddy\binaries\node\versions'
  if (Test-Path $homeNode) {
    $n = Get-ChildItem $homeNode -Directory | Sort-Object Name -Descending | Select-Object -First 1
    if ($n) { $node = Join-Path $n.FullName 'node.exe' }
  }
}
if (-not $node) { Write-Error '未找到 node，请先安装 Node.js'; exit 1 }
$cliArgs = @((Join-Path $Root 'scripts/apply.mjs'), '--port', "$Port", '--theme', $Theme, '--watch', "$Watch")
if ($Exe) { $cliArgs += @('--exe', $Exe) }
& $node @cliArgs
