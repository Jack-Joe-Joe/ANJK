' WorkBuddy ANJK meihua - hidden launcher used by shortcuts and the logon task.
' Resolves node.exe, then runs scripts\autostart.mjs --launch --quiet without any console window.
Option Explicit
Dim fso, shell, root, entry, nodePath
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
entry = fso.BuildPath(root, "scripts\autostart.mjs")
If Not fso.FileExists(entry) Then WScript.Quit 1
nodePath = ""
If WScript.Arguments.Count > 0 Then
  If fso.FileExists(WScript.Arguments(0)) Then nodePath = WScript.Arguments(0)
End If
If nodePath = "" Then nodePath = FindNode()
If nodePath = "" Then WScript.Quit 2
shell.Run """" & nodePath & """ """ & entry & """ --launch --quiet", 0, False

Function FindNode()
  Dim dirs, d, base, subFolder, candidate, best, bestName, bases
  FindNode = ""
  dirs = Split(shell.ExpandEnvironmentStrings("%PATH%"), ";")
  For Each d In dirs
    d = Trim(Replace(d, """", ""))
    If d <> "" Then
      candidate = fso.BuildPath(d, "node.exe")
      If fso.FileExists(candidate) Then
        FindNode = candidate
        Exit Function
      End If
    End If
  Next
  bases = Array("%USERPROFILE%\.workbuddy-ai\binaries\node\versions", "%USERPROFILE%\.workbuddy\binaries\node\versions")
  For Each base In bases
    base = shell.ExpandEnvironmentStrings(base)
    If fso.FolderExists(base) Then
      best = ""
      bestName = ""
      For Each subFolder In fso.GetFolder(base).SubFolders
        candidate = fso.BuildPath(subFolder.Path, "node.exe")
        If fso.FileExists(candidate) Then
          If best = "" Or subFolder.Name > bestName Then
            best = candidate
            bestName = subFolder.Name
          End If
        End If
      Next
      If best <> "" Then
        FindNode = best
        Exit Function
      End If
    End If
  Next
End Function
