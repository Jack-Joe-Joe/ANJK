<#
.SYNOPSIS
  WorkbuddyAI-ANJK-meihua — Windows 国际版一键安装
.DESCRIPTION
  等价于 install-autostart.ps1：接管快捷方式 + 注册登录自启 + 立即注入（默认星空主题，之后恢复上次选中的主题）
.PARAMETER Port
  CDP 调试端口，默认 9223
.PARAMETER Theme
  首次注入使用的主题，默认 starry-night
.PARAMETER Exe
  显式指定 WorkBuddyAI.exe 或 WorkBuddyAI-app.exe 路径
#>
[CmdletBinding()]
param(
  [int]$Port = 9223,
  [string]$Theme = "starry-night",
  [string]$Exe
)
$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'install-autostart.ps1') -Port $Port -Theme $Theme -Exe $Exe
