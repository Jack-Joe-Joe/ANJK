<#
.SYNOPSIS
  WorkbuddyAI-ANJK-meihua — 卸载「与应用同步启动」
.DESCRIPTION
  移除登录自启任务，并把接管的快捷方式还原为应用原生启动器（已注入的界面不受影响，需要时用 pause.ps1 移除）
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$ProductName = 'WorkbuddyAI-ANJK-meihua'
$TaskName = "$ProductName Autostart"
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Output "已移除登录自启任务：$TaskName"
} else {
  Write-Output "未找到登录自启任务：$TaskName"
}

$StatePath = Join-Path $env:LOCALAPPDATA "$ProductName\autostart.json"
if (Test-Path -LiteralPath $StatePath) {
  $shell = New-Object -ComObject WScript.Shell
  $wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
  $state = Get-Content -LiteralPath $StatePath -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($item in @($state.shortcuts)) {
    if (-not $item -or -not $item.path -or -not (Test-Path -LiteralPath $item.path)) { continue }
    $lnk = $shell.CreateShortcut($item.path)
    if (($lnk.TargetPath -ieq $wscript) -and ($lnk.Arguments -like '*launch.vbs*')) {
      $lnk.TargetPath = $item.target
      $lnk.Arguments = [string]$item.arguments
      $lnk.WorkingDirectory = [string]$item.workingDirectory
      $lnk.IconLocation = [string]$item.iconLocation
      $lnk.Description = [string]$item.description
      $lnk.Save()
      Write-Output "已还原快捷方式：$($item.path)"
    }
  }
  Remove-Item -LiteralPath $StatePath -Force
}
