<#
  PreToolUse(Bash) guard: stops destructive git history rewrites in shared repos.
  PowerShell twin of guard-git-history.sh.

  Denies:
    git commit --amend                          always (add a follow-up commit)
    git push -f | --force | --force-with-lease  unless command contains ALLOW-FORCE-PUSH
    git push <remote> +<ref>                    unless command contains ALLOW-FORCE-PUSH
    git push <remote> --delete main|master      always
    git push <remote> :main | :master           always

  FAILS OPEN on any parse problem.
#>
$ErrorActionPreference = 'Stop'

function Allow { '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow"}}'; exit 0 }
function Deny([string]$why) {
  $o = @{ hookSpecificOutput = @{
      hookEventName = 'PreToolUse'
      permissionDecision = 'deny'
      permissionDecisionReason = $why } }
  $o | ConvertTo-Json -Compress -Depth 5
  exit 0
}

function Split-ShellSegments([string]$s) {
  $segs = New-Object System.Collections.Generic.List[string]
  $buf = New-Object System.Text.StringBuilder
  $quote = [char]0
  $esc = $false
  for ($i = 0; $i -lt $s.Length; $i++) {
    $ch = $s[$i]
    if ($esc) { [void]$buf.Append($ch); $esc = $false; continue }
    if ($ch -eq '\' -and $quote -ne "'") { [void]$buf.Append($ch); $esc = $true; continue }
    if ($quote -ne [char]0) {
      [void]$buf.Append($ch)
      if ($ch -eq $quote) { $quote = [char]0 }
      continue
    }
    if ($ch -eq '"' -or $ch -eq "'") { $quote = $ch; [void]$buf.Append($ch); continue }
    if ($i + 1 -lt $s.Length -and (($ch -eq '&' -and $s[$i+1] -eq '&') -or ($ch -eq '|' -and $s[$i+1] -eq '|'))) {
      $seg = $buf.ToString().Trim(); if ($seg) { $segs.Add($seg) }
      $buf.Clear() | Out-Null; $i++; continue
    }
    if ($ch -eq ';' -or $ch -eq "`n" -or $ch -eq '|') {
      $seg = $buf.ToString().Trim(); if ($seg) { $segs.Add($seg) }
      $buf.Clear() | Out-Null; continue
    }
    [void]$buf.Append($ch)
  }
  $last = $buf.ToString().Trim(); if ($last) { $segs.Add($last) }
  return $segs
}

function Split-ShellTokens([string]$seg) {
  $toks = New-Object System.Collections.Generic.List[string]
  $buf = New-Object System.Text.StringBuilder
  $quote = [char]0
  $esc = $false
  $inTok = $false
  for ($i = 0; $i -lt $seg.Length; $i++) {
    $ch = $seg[$i]
    if ($esc) { [void]$buf.Append($ch); $esc = $false; $inTok = $true; continue }
    if ($ch -eq '\' -and $quote -ne "'") { $esc = $true; $inTok = $true; continue }
    if ($quote -ne [char]0) {
      if ($ch -eq $quote) { $quote = [char]0 } else { [void]$buf.Append($ch) }
      continue
    }
    if ($ch -eq '"' -or $ch -eq "'") { $quote = $ch; $inTok = $true; continue }
    if ([char]::IsWhiteSpace($ch)) {
      if ($inTok) { $toks.Add($buf.ToString()); $buf.Clear() | Out-Null; $inTok = $false }
      continue
    }
    [void]$buf.Append($ch); $inTok = $true
  }
  if ($inTok) { $toks.Add($buf.ToString()) }
  return $toks
}

function Get-GitParts([string]$seg) {
  $toks = Split-ShellTokens $seg
  if ($toks.Count -lt 2) { return $null }
  $idx = 0
  while ($idx -lt $toks.Count -and $toks[$idx] -match '^[A-Za-z_][A-Za-z0-9_]*=') { $idx++ }
  if ($idx -ge $toks.Count -or $toks[$idx] -notmatch '^(?i)git(\.exe)?$') { return $null }
  $i = $idx + 1
  $takesVal = @('-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env')
  while ($i -lt $toks.Count -and $toks[$i].StartsWith('-')) {
    if ($takesVal -contains $toks[$i]) { $i += 2 } else { $i++ }
  }
  if ($i -ge $toks.Count) { return $null }
  $rest = @()
  if ($i + 1 -lt $toks.Count) { $rest = @($toks[($i + 1)..($toks.Count - 1)]) }
  return @{ Sub = $toks[$i].ToLowerInvariant(); Args = $rest }
}

try {
  $raw = [Console]::In.ReadToEnd()
  if (-not $raw) { Allow }
  $payload = $raw | ConvertFrom-Json
  $cmd = [string]$payload.tool_input.command
  if (-not $cmd) { Allow }
  if ($cmd -notmatch '(?i)\bgit(\.exe)?\b') { Allow }
  $allowForce = $cmd -match 'ALLOW-FORCE-PUSH'

  foreach ($seg in (Split-ShellSegments $cmd)) {
    $g = Get-GitParts $seg
    if (-not $g) { continue }
    $a = @($g.Args)

    if ($g.Sub -eq 'commit') {
      for ($i = 0; $i -lt $a.Count; $i++) {
        $tok = $a[$i]
        if ($tok -eq '--') { break }
        if (@('-m', '-F', '-c', '-C', '--file', '--message', '--author', '--date') -contains $tok) { $i++; continue }
        if ($tok -eq '--amend') {
          Deny @"
BLOCKED: git commit --amend is a history rewrite and is banned in shared repos.

The commit you are about to amend may belong to another session or already be pushed.

Do this instead:
  git add <the file>
  git commit -m "fix: <what>"
"@
        }
      }
    }

    if ($g.Sub -eq 'push') {
      $deleting = ($a -contains '--delete') -or ($a -contains '-d')
      $trunkArg = @($a | Where-Object { $_ -match '^(refs/heads/)?(main|master)$' }).Count -gt 0
      $colonTrunk = @($a | Where-Object { $_ -match '^\+?:(refs/heads/)?(main|master)$' }).Count -gt 0
      if (($deleting -and $trunkArg) -or $colonTrunk) {
        Deny 'BLOCKED: this command deletes a trunk branch (main/master) on the remote. That is never part of an agent task; if it truly is needed, a human runs it.'
      }
      $force = @($a | Where-Object { $_ -match '^(-f|--force|--force-with-lease(=.*)?|--force-if-includes)$' -or $_ -match '^\+[^:\s]' })
      if ($force.Count -gt 0 -and -not $allowForce) {
        Deny @"
BLOCKED: force-push without an explicit request ($($force -join ' ')).

Rewriting a remote branch silently drops commits pushed by other sessions or teammates.

If the user explicitly asked for this push, re-run with: # ALLOW-FORCE-PUSH
(prefer --force-with-lease over --force).
"@
      }
    }
  }
  Allow
}
catch { Allow }
