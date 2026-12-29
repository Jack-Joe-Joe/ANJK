<#
.SYNOPSIS
  WorkBuddy-ANJK-meihua — 从国际版移除注入的美化（保留壁纸与设置）
.PARAMETER Port
  CDP 调试端口，默认 9223
#>
[CmdletBinding()]
param([int]$Port = 9223)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Error '未找到 node，请先安装 Node.js'; exit 1 }
& $node (Join-Path $Root 'src/cli.mjs') pause --port $Port
