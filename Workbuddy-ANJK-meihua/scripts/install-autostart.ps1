<#
.SYNOPSIS
  Workbuddy-ANJK-meihua — 安装「与应用同步启动」
.DESCRIPTION
  1) 把 WorkBuddy 国内版快捷方式（开始菜单 / 任务栏 / 桌面）指向隐藏启动器：
     每次点开应用都会带 CDP 调试端口启动并自动注入美化
  2) 注册当前用户登录任务：开机登录后自动启动应用并注入
  不常驻后台进程、不修改应用安装目录、不强制结束正在运行的应用
.PARAMETER Port
  CDP 调试端口，默认 9224
.PARAMETER Theme
  首次注入使用的主题，默认 starry-night（之后优先恢复上次选中的主题）
.PARAMETER Exe
  显式指定 WorkBuddy.exe、WorkBuddy-app.exe 或 WorkBuddyAI.exe 路径
.PARAMETER NoStart
  只安装配置，不立即执行一次注入
#>
[CmdletBinding()]
param(
  [int]$Port = 9224,
  [string]$Theme = "starry-night",
  [string]$Exe,
  [switch]$NoStart
)
$ErrorActionPreference = 'Stop'
$ProductName = 'Workbuddy-ANJK-meihua'
$Root = Split-Path -Parent $PSScriptRoot
$Launcher = Join-Path $Root 'scripts\launch.vbs'
if (-not (Test-Path -LiteralPath $Launcher)) { Write-Error "缺少 $Launcher"; exit 1 }

function Find-Node {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($base in @(
      (Join-Path $env:USERPROFILE '.workbuddy-ai\binaries\node\versions'),
      (Join-Path $env:USERPROFILE '.workbuddy\binaries\node\versions'))) {
    if (Test-Path -LiteralPath $base) {
      $dir = Get-ChildItem -LiteralPath $base -Directory | Sort-Object Name -Descending | Select-Object -First 1
      if ($dir) {
        $candidate = Join-Path $dir.FullName 'node.exe'
        if (Test-Path -LiteralPath $candidate) { return $candidate }
      }
    }
  }
  return $null
}
$Node = Find-Node
if (-not $Node) { Write-Error '未找到 node，请先安装 Node.js'; exit 1 }

$ProcessNames = @('WorkBuddy-app.exe', 'WorkBuddy.exe')
$LauncherNames = @('WorkBuddy.exe')
$StateDir = Join-Path $env:LOCALAPPDATA $ProductName
$StatePath = Join-Path $StateDir 'autostart.json'
$State = $null
if (Test-Path -LiteralPath $StatePath) {
  try { $State = Get-Content -LiteralPath $StatePath -Raw -Encoding UTF8 | ConvertFrom-Json } catch { $State = $null }
}

function Resolve-AppTarget {
  if ($Exe -and (Test-Path -LiteralPath $Exe)) { return (Resolve-Path -LiteralPath $Exe).Path }
  if ($env:WORKBUDDY_EXE -and (Test-Path -LiteralPath $env:WORKBUDDY_EXE)) { return $env:WORKBUDDY_EXE }
  $proc = Get-CimInstance Win32_Process | Where-Object { $ProcessNames -contains $_.Name -and $_.CommandLine -and $_.CommandLine -notmatch '--type=' } | Select-Object -First 1
  if ($proc -and $proc.ExecutablePath -and (Test-Path -LiteralPath $proc.ExecutablePath)) { return $proc.ExecutablePath }
  if ($State -and $State.app -and (Test-Path -LiteralPath $State.app)) { return $State.app }
  foreach ($base in @(
      (Join-Path $env:LOCALAPPDATA 'Programs\WorkBuddy'),
      (Join-Path $env:ProgramFiles 'WorkBuddy'),
      (Join-Path ${env:ProgramFiles(x86)} 'WorkBuddy'))) {
    foreach ($name in $LauncherNames) {
      $candidate = Join-Path $base $name
      if (Test-Path -LiteralPath $candidate) { return $candidate }
    }
  }
  return $null
}

$AppTarget = Resolve-AppTarget
if (-not $AppTarget) { Write-Error '未找到 WorkBuddy 国内版，请用 -Exe 指定 WorkBuddy.exe、WorkBuddy-app.exe 或 WorkBuddyAI.exe 路径'; exit 1 }
# 拿到的是 versions\<v>\WorkBuddy-app.exe 时，优先改用同根的启动器（负责转发 --remote-debugging-port）
$AppTargetResolved = $AppTarget
if ($AppTarget -match '\\versions\\[^\\]+\\[^\\]+$') {
  $versionRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $AppTarget))
  foreach ($name in $LauncherNames) {
    $candidate = Join-Path $versionRoot $name
    if (Test-Path -LiteralPath $candidate) { $AppTargetResolved = $candidate; break }
  }
}

# ---- 1) 接管快捷方式（保留原图标与描述，首次接管前备份原始属性）----
$WScript = Join-Path $env:WINDIR 'System32\wscript.exe'
$LauncherArgs = '//B //Nologo "' + $Launcher + '"'
$Shortcuts = @()
if ($State -and $State.shortcuts) { $Shortcuts = @($State.shortcuts) }
$dirs = @(
  (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'),
  (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar'),
  (Join-Path $env:USERPROFILE 'Desktop'),
  (Join-Path $env:PUBLIC 'Desktop')
)
$shell = New-Object -ComObject WScript.Shell
$patched = 0
foreach ($dir in $dirs) {
  if (-not (Test-Path -LiteralPath $dir)) { continue }
  foreach ($file in Get-ChildItem -LiteralPath $dir -Recurse -Filter '*.lnk' -ErrorAction SilentlyContinue) {
    $lnk = $shell.CreateShortcut($file.FullName)
    $target = $lnk.TargetPath
    # 只认领指向本插件启动器的快捷方式；指向另一版（国际版/国内版）启动器的不动
    $isOurs = ($target -ieq $WScript) -and ($lnk.Arguments -like "*$Launcher*")
    if (($target -ieq $WScript) -and ($lnk.Arguments -like '*launch.vbs*') -and -not $isOurs) { continue }
    if ($isOurs) {
      if ($lnk.Arguments -ne $LauncherArgs -or $lnk.WorkingDirectory -ne $Root) {
        $lnk.Arguments = $LauncherArgs
        $lnk.WorkingDirectory = $Root
        $lnk.Save()
        Write-Output "已更新快捷方式：$($file.FullName)"
      }
      $patched += 1
      continue
    }
    $isApp = $false
    if ($target) {
      $leaf = Split-Path -Leaf $target
      if (($LauncherNames + $ProcessNames) -contains $leaf) { $isApp = $true }
      if ($target -ieq $AppTarget -or $target -ieq $AppTargetResolved) { $isApp = $true }
    }
    if (-not $isApp) { continue }
    if (-not ($Shortcuts | Where-Object { $_.path -ieq $file.FullName })) {
      $Shortcuts += [pscustomobject]@{
        path             = $file.FullName
        target           = $lnk.TargetPath
        arguments        = $lnk.Arguments
        workingDirectory = $lnk.WorkingDirectory
        iconLocation     = $lnk.IconLocation
        description      = $lnk.Description
      }
    }
    $lnk.TargetPath = $WScript
    $lnk.Arguments = $LauncherArgs
    $lnk.WorkingDirectory = $Root
    $lnk.Save()
    $patched += 1
    Write-Output "已接管快捷方式：$($file.FullName)"
  }
}
if ($patched -eq 0) { Write-Output '未找到 WorkBuddy 国内版快捷方式：仅注册登录自启任务（可手动运行 scripts\autostart.mjs）' }

# ---- 2) 注册登录自启任务 ----
$TaskName = "$ProductName Autostart"
$Action = New-ScheduledTaskAction -Execute $WScript -Argument $LauncherArgs -WorkingDirectory $Root
$Trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
try { $Trigger.Delay = 'PT15S' } catch { }
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
$Principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Principal $Principal -Force | Out-Null
Write-Output "已注册登录自启任务：$TaskName"

# ---- 3) 保存状态（应用路径 + 快捷方式备份）----
New-Item -ItemType Directory -Force -Path $StateDir | Out-Null
[ordered]@{
  app       = $AppTargetResolved
  port      = $Port
  launcher  = $Launcher
  shortcuts = @($Shortcuts)
} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $StatePath -Encoding UTF8

# ---- 4) 立即执行一次（应用未运行会带调试端口启动；运行中未开端口时不会强杀）----
if (-not $NoStart) {
  & $Node (Join-Path $Root 'scripts\autostart.mjs') --launch --port $Port --theme $Theme
  if ($LASTEXITCODE -eq 2) {
    Write-Output '提示：应用当前正在运行但未开启调试端口。请完全退出应用后，从快捷方式（或重新登录）打开，即可自动加载美化。'
  }
}
