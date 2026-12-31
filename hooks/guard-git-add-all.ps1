<#
  PreToolUse(Bash) guard: stops pathless staging (`git add -A`, `git add .`,
  `git commit -a`) in shared repositories. PowerShell twin of guard-git-add-all.sh.

  Why: in any repo where another session or background task may leave uncommitted
  files beside yours, a pathless add sweeps unrelated work or conflict markers into
  your commit under your message. Stage explicit paths instead.

  Denies (unless command contains the receipt token ALLOW-ADD-ALL):
    git add -A | --all | -u | --update   with no pathspec
    git add . | ./ | :/ | :/. | *        (whole tree by another name)
    git commit -a | -am | --all          (implicit add of all tracked changes)

  Allows:
    git add <path> <path>
    git add -A -- <dir>                  (scoped to an explicit directory)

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
  if ($cmd -match 'ALLOW-ADD-ALL') { Allow }
  if ($cmd -notmatch '(?i)\bgit(\.exe)?\b') { Allow }

  foreach ($seg in (Split-ShellSegments $cmd)) {
    $g = Get-GitParts $seg
    if (-not $g) { continue }
    $a = @($g.Args)

    if ($g.Sub -eq 'add') {
      $flags = New-Object System.Collections.Generic.List[string]
      $paths = New-Object System.Collections.Generic.List[string]
      $afterDd = $false
      foreach ($tok in $a) {
        if ($tok -eq '--' -and -not $afterDd) { $afterDd = $true; continue }
        if (-not $afterDd -and $tok.StartsWith('-')) { $flags.Add($tok) } else { $paths.Add($tok) }
      }
      $sweeping = @($flags | Where-Object { $_ -match '^(-A|--all|-u|--update|--no-ignore-removal)$' }).Count -gt 0
      $wholeTree = @($paths | Where-Object { $_ -match '^(\.|\./|:/|:/\.|\*)$' }).Count -gt 0
      if (($sweeping -and $paths.Count -eq 0) -or $wholeTree) {
        Deny @"
BLOCKED: pathless staging in a shared checkout.

  $seg

Other sessions or background tasks may hold uncommitted work beside yours.
A pathless add sweeps all of it into your commit under your message.

Do this instead:
  git status --short
  git add <path> <path>
  git add -A -- <dir>   # scoped to a directory you own

If the user explicitly asked for a whole-tree commit, re-run with: # ALLOW-ADD-ALL
"@
      }
    }

    if ($g.Sub -eq 'commit') {
      $implicit = New-Object System.Collections.Generic.List[string]
      for ($i = 0; $i -lt $a.Count; $i++) {
        $tok = $a[$i]
        if ($tok -eq '--') { break }
        if (@('-m', '-F', '-c', '-C', '--file', '--message', '--author', '--date') -contains $tok) { $i++; continue }
        if ($tok -eq '--all' -or $tok -match '^-[a-zA-Z]*a[a-zA-Z]*$') { $implicit.Add($tok) }
      }
      if ($implicit.Count -gt 0) {
        Deny @"
BLOCKED: git commit $($implicit -join ' ') implicitly stages every tracked change,
which is the same sweep as git add -A.

Do this instead:
  git add <path> <path>
  git commit -m "<message>"

If the user explicitly asked for it, re-run with: # ALLOW-ADD-ALL
"@
      }
    }
  }
  Allow
}
catch { Allow }
