<#
.SYNOPSIS
  WorkbuddyAI-ANJK-meihua — 从国际版移除当前注入的美化（恢复原生界面，保留自启动与设置）
.PARAMETER Port
  CDP 调试端口，默认 9223
#>
[CmdletBinding()]
param([int]$Port = 9223)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
  foreach ($base in @(
      (Join-Path $env:USERPROFILE '.workbuddy-ai\binaries\node\versions'),
      (Join-Path $env:USERPROFILE '.workbuddy\binaries\node\versions'))) {
    if (Test-Path -LiteralPath $base) {
      $dir = Get-ChildItem -LiteralPath $base -Directory | Sort-Object Name -Descending | Select-Object -First 1
      if ($dir) {
        $candidate = Join-Path $dir.FullName 'node.exe'
        if (Test-Path -LiteralPath $candidate) { $node = $candidate; break }
      }
    }
  }
}
if (-not $node) { Write-Error '未找到 node，请先安装 Node.js'; exit 1 }
& $node (Join-Path $Root 'src\cli.mjs') pause --port $Port
