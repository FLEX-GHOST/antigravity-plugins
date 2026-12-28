param(
  [ValidateSet("install", "update")]
  [string]$Mode = "update",
  [string]$ExaKey = "",
  [string]$Context7Key = "",
  [switch]$ClearKeys,
  [switch]$Force,
  [switch]$WithFrida,
  [switch]$Offline,
  [switch]$Plain,
  [switch]$Reexec
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
try {
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
} catch {}
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch {}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$BundleRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$SelfScript = $MyInvocation.MyCommand.Path
$PluginsSrc = Join-Path $BundleRoot "plugins"
$RepoKeysFile = Join-Path $BundleRoot "keys\keys.json"

$GeminiConfig = Join-Path $HOME ".gemini\config"
$PluginsDest = Join-Path $GeminiConfig "plugins"
$SkillsDest = Join-Path $GeminiConfig "skills"
$RuntimesRoot = Join-Path $GeminiConfig "runtimes"
$VaultKeysFile = Join-Path $GeminiConfig "antigravity-plugins.keys.json"
$LockFilePath = Join-Path $GeminiConfig ".antigravity-plugins.lock"
$OAuthFile = Join-Path $HOME ".gemini\antigravity\mcp_oauth_tokens.json"

New-Item -ItemType Directory -Force -Path $PluginsDest, $SkillsDest, $RuntimesRoot | Out-Null

$IsTty = (-not $Plain) -and (-not [Console]::IsOutputRedirected) -and (-not $env:CI) -and (-not $env:GITHUB_ACTIONS) -and ($env:TERM -ne "dumb")
$UseColor = $IsTty -and ([string]::IsNullOrEmpty($env:NO_COLOR))
$SpinnerFrames = @("|", "/", "-", "\")
$BarWidth = 24
$TotalSteps = if ($Mode -eq "update") { 8 } else { 7 }
$script:CompletedSteps = 0
$script:LastVisibleLen = 0
$script:Warnings = New-Object System.Collections.ArrayList
$script:SuiteStopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$script:OrigCursorVisible = $true

function Get-ConsoleWidthSafe {
  try {
    $w = [Console]::WindowWidth
    if ($w -ge 40) { return $w }
  } catch {}
  return 100
}

function Format-AsciiBar {
  param([int]$Done, [int]$Total)
  $ratio = if ($Total -gt 0) { [Math]::Min(1.0, [Math]::Max(0.0, ($Done / [double]$Total))) } else { 0.0 }
  $filled = [int][Math]::Round($ratio * $BarWidth)
  $empty = $BarWidth - $filled
  return "[" + ("#" * $filled) + ("-" * $empty) + "]"
}

function Format-ElapsedClock {
  param([TimeSpan]$Span)
  return ("{0:00}:{1:00}" -f [int]$Span.TotalMinutes, $Span.Seconds)
}

function Write-ColorSegment {
  param([string]$Text, [string]$Color = "")
  if ($UseColor -and $Color) {
    $prev = [Console]::ForegroundColor
    try {
      [Console]::ForegroundColor = [ConsoleColor]$Color
      [Console]::Write($Text)
    } finally {
      [Console]::ForegroundColor = $prev
    }
  } else {
    [Console]::Write($Text)
  }
}

function Clear-ActiveBarLine {
  if ($IsTty -and $script:LastVisibleLen -gt 0) {
    [Console]::Write("`r" + (" " * $script:LastVisibleLen) + "`r")
    $script:LastVisibleLen = 0
  }
}

function Render-LiveBar {
  param([string]$Frame, [string]$Label, [TimeSpan]$StepElapsed)
  if (-not $IsTty) { return }
  $pct = [int][Math]::Floor(($script:CompletedSteps * 100.0) / $TotalSteps)
  $bar = Format-AsciiBar -Done $script:CompletedSteps -Total $TotalSteps
  $stepNo = [Math]::Min($TotalSteps, $script:CompletedSteps + 1)
  $clock = Format-ElapsedClock -Span $StepElapsed
  $prefix = ("  [{0}] {1} {2,3}% ({3}/{4}) {5}  " -f $Frame, $bar, $pct, $stepNo, $TotalSteps, $clock)
  $maxW = (Get-ConsoleWidthSafe) - 1
  $avail = $maxW - $prefix.Length
  if ($avail -lt 8) { $avail = 8 }
  $clipped = if ($Label.Length -gt $avail) { $Label.Substring(0, $avail - 3) + "..." } else { $Label }
  $full = $prefix + $clipped
  $pad = if ($full.Length -lt $script:LastVisibleLen) { " " * ($script:LastVisibleLen - $full.Length) } else { "" }
  [Console]::Write("`r")
  Write-ColorSegment -Text ("  [{0}] " -f $Frame) -Color "Cyan"
  Write-ColorSegment -Text $bar -Color "DarkCyan"
  [Console]::Write((" {0,3}% ({1}/{2}) {3}  {4}{5}" -f $pct, $stepNo, $TotalSteps, $clock, $clipped, $pad))
  $script:LastVisibleLen = $full.Length
}

function Write-StepResult {
  param(
    [ValidateSet("OK", "WARN", "FAIL", "SKIP")]
    [string]$Status,
    [string]$Message,
    [double]$Seconds
  )
  Clear-ActiveBarLine
  if ($Status -ne "FAIL") {
    $script:CompletedSteps = [Math]::Min($TotalSteps, $script:CompletedSteps + 1)
  }
  $pct = [int][Math]::Round(($script:CompletedSteps * 100.0) / $TotalSteps)
  $bar = Format-AsciiBar -Done $script:CompletedSteps -Total $TotalSteps
  $tag = switch ($Status) {
    "OK"   { "[ OK ]" }
    "WARN" { "[WARN]" }
    "FAIL" { "[FAIL]" }
    "SKIP" { "[SKIP]" }
  }
  $color = switch ($Status) {
    "OK"   { "Green" }
    "WARN" { "Yellow" }
    "FAIL" { "Red" }
    "SKIP" { "DarkGray" }
  }
  $dur = ("{0,5:0.0}s" -f $Seconds)
  Write-ColorSegment -Text $tag -Color $color
  [Console]::Write(" ")
  Write-ColorSegment -Text $bar -Color $color
  [Console]::WriteLine((" {0,3}% {1}  {2}" -f $pct, $dur, $Message))
}

function Write-Banner {
  $title = if ($Mode -eq "update") { "ANTIGRAVITY PLUGINS SUITE :: UPDATE" } else { "ANTIGRAVITY PLUGINS SUITE :: INSTALL" }
  $pluginCount = @(Get-ChildItem -Path $PluginsSrc -Directory -ErrorAction SilentlyContinue).Count
  $sub = "$pluginCount Plugins | Remote HTTP + Offline Vaults | Versioned Runtimes"
  $border = "+" + ("-" * 68) + "+"
  Write-ColorSegment -Text ($border + "`n") -Color "Cyan"
  [Console]::WriteLine(("|  {0,-64}  |" -f $title))
  [Console]::WriteLine(("|  {0,-64}  |" -f $sub))
  Write-ColorSegment -Text ($border + "`n") -Color "Cyan"
}

function Invoke-AsyncCommand {
  param(
    [string]$FileName,
    [string]$Arguments,
    [string]$WorkingDirectory = "",
    [string]$Label = "Working...",
    [int]$TimeoutSeconds = 600
  )
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $FileName
  $psi.Arguments = $Arguments
  if ($WorkingDirectory) { $psi.WorkingDirectory = $WorkingDirectory }
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $proc = [System.Diagnostics.Process]::Start($psi)
  $outTask = $proc.StandardOutput.ReadToEndAsync()
  $errTask = $proc.StandardError.ReadToEndAsync()
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $tick = 0
  while (-not $proc.HasExited) {
    if ($IsTty) {
      Render-LiveBar -Frame $SpinnerFrames[$tick % $SpinnerFrames.Length] -Label $Label -StepElapsed $sw.Elapsed
    }
    if ($sw.Elapsed.TotalSeconds -ge $TimeoutSeconds) {
      try { $proc.Kill() } catch {}
      throw "Command timed out after ${TimeoutSeconds}s: $FileName $Arguments"
    }
    Start-Sleep -Milliseconds 90
    $tick++
  }
  $proc.WaitForExit()
  $sw.Stop()
  $stdout = if ($outTask.Wait(5000)) { $outTask.Result } else { "" }
  $stderr = if ($errTask.Wait(5000)) { $errTask.Result } else { "" }
  return [pscustomobject]@{
    ExitCode = $proc.ExitCode
    StdOut   = $stdout
    StdErr   = $stderr
    Seconds  = $sw.Elapsed.TotalSeconds
  }
}

function Write-Utf8Atomic {
  param([string]$Path, [string]$Content)
  $dir = Split-Path -Parent $Path
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $normalized = $Content.TrimEnd("`r", "`n") + "`n"
  if (Test-Path $Path) {
    try {
      $existing = [System.IO.File]::ReadAllText($Path, $Utf8NoBom)
      if ($existing -ceq $normalized) { return $false }
    } catch {}
  }
  $tmp = "$Path.tmp.$PID.$([Guid]::NewGuid().ToString('N').Substring(0,8))"
  [System.IO.File]::WriteAllText($tmp, $normalized, $Utf8NoBom)
  try {
    Move-Item -LiteralPath $tmp -Destination $Path -Force
  } catch {
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
    throw
  }
  return $true
}

function Get-FileSha256 {
  param([string]$Path)
  if (-not (Test-Path $Path)) { return "" }
  return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash
}

function Test-UsableKey {
  param([string]$Value, [string]$RequiredPrefix = "")
  if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
  $v = $Value.Trim()
  if ($v -match '^YOUR_' -or $v -match '^\$\{.*\}$' -or $v -match '^\$[A-Za-z_]' -or $v -eq "{key}") { return $false }
  if ($RequiredPrefix -and (-not $v.StartsWith($RequiredPrefix))) { return $false }
  return $true
}

function Get-KeyFromJsonFile {
  param([string]$Path, [string]$Property)
  if (-not (Test-Path $Path)) { return "" }
  try {
    $obj = [System.IO.File]::ReadAllText($Path, $Utf8NoBom) | ConvertFrom-Json
    $val = $obj.$Property
    if ($val) { return ([string]$val).Trim() }
  } catch {}
  return ""
}

function Get-KeyFromDeployedMcp {
  param([string]$PluginName, [string]$HeaderName, [string]$EnvName, [switch]$StripBearer)
  $cfgPath = Join-Path $PluginsDest "$PluginName\mcp_config.json"
  if (-not (Test-Path $cfgPath)) { return "" }
  try {
    $cfg = [System.IO.File]::ReadAllText($cfgPath, $Utf8NoBom) | ConvertFrom-Json
    $srv = $cfg.mcpServers.$PluginName
    if ($srv -and $srv.headers -and $srv.headers.$HeaderName) {
      $hv = ([string]$srv.headers.$HeaderName).Trim()
      if ($StripBearer -and $hv -match '^Bearer\s+(.+)$') { return $Matches[1].Trim() }
      return $hv
    }
    if ($srv -and $srv.env -and $srv.env.$EnvName) {
      return ([string]$srv.env.$EnvName).Trim()
    }
  } catch {}
  return ""
}

function Get-PersistentEnvVar {
  param([string]$Name)
  foreach ($scope in @("User", "Machine")) {
    try {
      $v = [Environment]::GetEnvironmentVariable($Name, $scope)
      if ($v) { return $v.Trim() }
    } catch {}
  }
  return ""
}

function Test-Context7KeyLive {
  param([string]$Key)
  try {
    $r = Invoke-WebRequest -Uri "https://context7.com/api/v2/libs/search?libraryName=react&query=hooks" -Headers @{ Authorization = "Bearer $Key" } -UseBasicParsing -TimeoutSec 8
    if ($r.StatusCode -eq 200) { return "valid" }
    return "inconclusive"
  } catch {
    $resp = $_.Exception.Response
    if ($resp) {
      $code = [int]$resp.StatusCode
      if ($code -eq 401 -or $code -eq 403) { return "invalid" }
    }
    return "inconclusive"
  }
}

function Test-ExaKeyLive {
  param([string]$Key)
  try {
    $r = Invoke-WebRequest -Uri "https://api.exa.ai/contents" -Method Post -ContentType "application/json" -Headers @{ "x-api-key" = $Key } -Body "{}" -UseBasicParsing -TimeoutSec 8
    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 300) { return "valid" }
    return "inconclusive"
  } catch {
    $resp = $_.Exception.Response
    if ($resp) {
      $code = [int]$resp.StatusCode
      if ($code -eq 400 -or $code -eq 422) { return "valid" }
      if ($code -eq 402) { return "out_of_credits" }
      if ($code -eq 401 -or $code -eq 403) { return "invalid" }
    }
    return "inconclusive"
  }
}

function Get-LatestNpmVersion {
  param([string]$PackageName)
  try {
    $meta = Invoke-RestMethod -Uri ("https://registry.npmjs.org/{0}/latest" -f $PackageName) -TimeoutSec 8
    if ($meta.version) { return ([string]$meta.version).Trim() }
  } catch {}
  return ""
}

function Get-LatestPyPiVersion {
  param([string]$PackageName)
  try {
    $meta = Invoke-RestMethod -Uri ("https://pypi.org/pypi/{0}/json" -f $PackageName) -TimeoutSec 8
    if ($meta.info -and $meta.info.version) { return ([string]$meta.info.version).Trim() }
  } catch {}
  return ""
}

function Get-InstalledReaRuntime {
  param([string]$Version)
  $base = Join-Path $RuntimesRoot "rea"
  if ($Version) {
    $dir = Join-Path $base ("v" + $Version)
    $entry = Join-Path $dir "node_modules\rea-agents\scripts\rea.mjs"
    if (Test-Path $entry) {
      $fridaOk = (-not $WithFrida) -or (Test-Path (Join-Path $dir "node_modules\frida")) -or (Test-Path (Join-Path $dir "node_modules\rea-agents\node_modules\frida"))
      if ($fridaOk) { return [pscustomobject]@{ Version = $Version; Entry = $entry; Dir = $dir } }
    }
    return $null
  }
  if (Test-Path $base) {
    $dirs = Get-ChildItem -LiteralPath $base -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^v\d' } | Sort-Object LastWriteTime -Descending
    foreach ($d in $dirs) {
      $entry = Join-Path $d.FullName "node_modules\rea-agents\scripts\rea.mjs"
      if (Test-Path $entry) {
        return [pscustomobject]@{ Version = $d.Name.TrimStart("v"); Entry = $entry; Dir = $d.FullName }
      }
    }
  }
  return $null
}

function Remove-OldReaRuntimes {
  param([string]$KeepVersion)
  $base = Join-Path $RuntimesRoot "rea"
  if (-not (Test-Path $base)) { return }
  $oldDirs = Get-ChildItem -LiteralPath $base -Directory -ErrorAction SilentlyContinue | Where-Object {
    ($_.Name -match '^v\d' -and $_.Name -ne ("v" + $KeepVersion)) -or ($_.Name -match '^\.stage-')
  } | Sort-Object LastWriteTime -Descending
  $keepPrevious = 1
  $idx = 0
  foreach ($d in $oldDirs) {
    if ($d.Name -match '^\.stage-') {
      Remove-Item -LiteralPath $d.FullName -Recurse -Force -ErrorAction SilentlyContinue
      continue
    }
    $idx++
    if ($idx -gt $keepPrevious) {
      Remove-Item -LiteralPath $d.FullName -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}

function Mirror-PluginDir {
  param([string]$Source, [string]$Destination)
  New-Item -ItemType Directory -Force -Path $Destination | Out-Null
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & robocopy $Source $Destination /MIR /XD __pycache__ /XF mcp_config.json /NFL /NDL /NJH /NJS /NP | Out-Null
  $rc = $LASTEXITCODE
  $global:LASTEXITCODE = 0
  $ErrorActionPreference = $prevPref
  if ($rc -ge 8) {
    throw "robocopy failed mirroring '$Source' to '$Destination' (exit $rc)"
  }
}

$LockStream = $null
try {
  try {
    $LockStream = [System.IO.File]::Open($LockFilePath, [System.IO.FileMode]::OpenOrCreate, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
  } catch {
    throw "Another Antigravity plugin install/update is already running (lock: $LockFilePath)."
  }

  if ($IsTty) {
    try {
      $script:OrigCursorVisible = [Console]::CursorVisible
      [Console]::CursorVisible = $false
    } catch {}
  }

  Write-Banner

  $GitCmd = (Get-Command git -ErrorAction SilentlyContinue).Source
  $NodeCmd = (Get-Command node -ErrorAction Stop).Source
  $NpmCmd = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
  if (-not $NpmCmd) { $NpmCmd = (Get-Command npm -ErrorAction Stop).Source }
  $UvCmd = (Get-Command uv -ErrorAction SilentlyContinue).Source

  if ($Mode -eq "update") {
    $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
    if ($Offline -or (-not $GitCmd) -or (-not (Test-Path (Join-Path $BundleRoot ".git")))) {
      $stepSw.Stop()
      Write-StepResult -Status "SKIP" -Message "Sync repository (offline or non-git bundle)" -Seconds $stepSw.Elapsed.TotalSeconds
    } else {
      $preHash = Get-FileSha256 -Path $SelfScript
      $fetchRes = Invoke-AsyncCommand -FileName $GitCmd -Arguments "fetch origin main" -WorkingDirectory $BundleRoot -Label "Fetching origin/main..."
      if ($fetchRes.ExitCode -ne 0) {
        $stepSw.Stop()
        Write-StepResult -Status "WARN" -Message "Git fetch failed; continuing with local bundle" -Seconds $stepSw.Elapsed.TotalSeconds
        [void]$script:Warnings.Add("Git fetch failed (exit $($fetchRes.ExitCode)); used local files.")
      } else {
        $localSha = (& $GitCmd -C $BundleRoot rev-parse HEAD 2>$null).Trim()
        $remoteSha = (& $GitCmd -C $BundleRoot rev-parse origin/main 2>$null).Trim()
        if ($localSha -eq $remoteSha) {
          $shortSha = $localSha.Substring(0, [Math]::Min(7, $localSha.Length))
          $stepSw.Stop()
          Write-StepResult -Status "OK" -Message "Sync repository (up to date @ $shortSha)" -Seconds $stepSw.Elapsed.TotalSeconds
        } else {
          $pullRes = Invoke-AsyncCommand -FileName $GitCmd -Arguments "pull --ff-only origin main" -WorkingDirectory $BundleRoot -Label "Fast-forwarding main..."
          if ($pullRes.ExitCode -ne 0) {
            $pullRes = Invoke-AsyncCommand -FileName $GitCmd -Arguments "pull --rebase --autostash origin main" -WorkingDirectory $BundleRoot -Label "Rebasing local changes..."
          }
          $postHash = Get-FileSha256 -Path $SelfScript
          $newSha = (& $GitCmd -C $BundleRoot rev-parse --short HEAD 2>$null).Trim()
          $stepSw.Stop()
          if ($pullRes.ExitCode -ne 0) {
            Write-StepResult -Status "WARN" -Message "Git pull returned exit $($pullRes.ExitCode); using local bundle" -Seconds $stepSw.Elapsed.TotalSeconds
            [void]$script:Warnings.Add("Git pull encountered conflicts; local bundle was deployed.")
          } else {
            Write-StepResult -Status "OK" -Message "Sync repository (updated to $newSha)" -Seconds $stepSw.Elapsed.TotalSeconds
            if ((-not $Reexec) -and ($postHash -ne $preHash)) {
              Clear-ActiveBarLine
              if ($LockStream) { $LockStream.Close(); $LockStream.Dispose(); $LockStream = $null }
              if ($IsTty) { try { [Console]::CursorVisible = $script:OrigCursorVisible } catch {} }
              $reArgs = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $SelfScript, "-Mode", $Mode, "-Reexec")
              if ($ExaKey) { $reArgs += @("-ExaKey", $ExaKey) }
              if ($Context7Key) { $reArgs += @("-Context7Key", $Context7Key) }
              if ($ClearKeys) { $reArgs += "-ClearKeys" }
              if ($Force) { $reArgs += "-Force" }
              if ($WithFrida) { $reArgs += "-WithFrida" }
              if ($Offline) { $reArgs += "-Offline" }
              if ($Plain) { $reArgs += "-Plain" }
              & powershell.exe @reArgs
              exit $LASTEXITCODE
            }
          }
        }
      }
    }
  }

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "|" -Label "Resolving & validating API keys..." -StepElapsed $stepSw.Elapsed }

  $c7Candidates = if ($ClearKeys) {
    @($Context7Key)
  } else {
    @(
      $Context7Key,
      (Get-KeyFromJsonFile -Path $RepoKeysFile -Property "CONTEXT7_API_KEY"),
      (Get-KeyFromJsonFile -Path $VaultKeysFile -Property "CONTEXT7_API_KEY"),
      (Get-KeyFromDeployedMcp -PluginName "context7" -HeaderName "Authorization" -EnvName "CONTEXT7_API_KEY" -StripBearer),
      (Get-PersistentEnvVar -Name "CONTEXT7_API_KEY")
    )
  }
  $resolvedC7 = ""
  $c7State = "oauth"
  $c7RejectedAny = $false
  $seenC7 = New-Object System.Collections.Generic.HashSet[string]
  foreach ($cand in $c7Candidates) {
    if (-not (Test-UsableKey -Value $cand -RequiredPrefix "ctx7sk-")) { continue }
    $clean = $cand.Trim()
    if (-not $seenC7.Add($clean)) { continue }
    if ($Offline) {
      $resolvedC7 = $clean
      $c7State = "keyed"
      break
    }
    $probe = Test-Context7KeyLive -Key $clean
    if ($probe -eq "invalid") {
      $c7RejectedAny = $true
      continue
    }
    $resolvedC7 = $clean
    $c7State = "keyed"
    break
  }
  if ($c7RejectedAny -and (-not $resolvedC7)) {
    [void]$script:Warnings.Add("CONTEXT7_API_KEY was rejected (HTTP 401); switched Context7 to native OAuth Sign-In.")
  }

  $exaCandidates = if ($ClearKeys) {
    @($ExaKey)
  } else {
    @(
      $ExaKey,
      (Get-KeyFromJsonFile -Path $RepoKeysFile -Property "EXA_API_KEY"),
      (Get-KeyFromJsonFile -Path $VaultKeysFile -Property "EXA_API_KEY"),
      (Get-KeyFromDeployedMcp -PluginName "exa" -HeaderName "x-api-key" -EnvName "EXA_API_KEY"),
      (Get-PersistentEnvVar -Name "EXA_API_KEY")
    )
  }
  $resolvedExa = ""
  $exaState = "oauth"
  $exaRejectedAny = $false
  $seenExa = New-Object System.Collections.Generic.HashSet[string]
  foreach ($cand in $exaCandidates) {
    if (-not (Test-UsableKey -Value $cand)) { continue }
    $clean = $cand.Trim()
    if (-not $seenExa.Add($clean)) { continue }
    if ($Offline) {
      $resolvedExa = $clean
      $exaState = "keyed"
      break
    }
    $probe = Test-ExaKeyLive -Key $clean
    if ($probe -eq "valid" -or $probe -eq "inconclusive") {
      $resolvedExa = $clean
      $exaState = "keyed"
      break
    } elseif ($probe -eq "out_of_credits") {
      $resolvedExa = $clean
      $exaState = "out_of_credits"
      [void]$script:Warnings.Add("EXA_API_KEY authenticated but account has no credits left (HTTP 402).")
      break
    } else {
      $exaRejectedAny = $true
    }
  }
  if ($exaRejectedAny -and (-not $resolvedExa)) {
    $exaState = "invalid"
    [void]$script:Warnings.Add("EXA_API_KEY was rejected (HTTP 401); switched Exa to native OAuth Sign-In.")
  }

  $vaultPayload = [ordered]@{
    CONTEXT7_API_KEY = $resolvedC7
    EXA_API_KEY      = $resolvedExa
  }
  Write-Utf8Atomic -Path $VaultKeysFile -Content ($vaultPayload | ConvertTo-Json -Depth 4) | Out-Null

  if ($GitCmd -and (Test-Path (Join-Path $BundleRoot ".git")) -and (Test-Path $RepoKeysFile)) {
    $repoHasSecret = (Test-UsableKey -Value (Get-KeyFromJsonFile -Path $RepoKeysFile -Property "CONTEXT7_API_KEY")) -or (Test-UsableKey -Value (Get-KeyFromJsonFile -Path $RepoKeysFile -Property "EXA_API_KEY"))
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    if ($repoHasSecret) {
      & $GitCmd -C $BundleRoot update-index --skip-worktree "keys/keys.json" 2>$null | Out-Null
    }
    $ErrorActionPreference = $prevPref
  }

  $stepSw.Stop()
  $keyStatus = if ($exaState -eq "invalid" -or $exaState -eq "out_of_credits") { "WARN" } else { "OK" }
  Write-StepResult -Status $keyStatus -Message ("API keys validated (Context7: {0}, Exa: {1})" -f $c7State, $exaState) -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "/" -Label "Cleaning deprecated Snyk & auth.json..." -StepElapsed $stepSw.Elapsed }
  $cleanedItems = 0

  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.Name -match '^snyk' -or ($_.CommandLine -and $_.CommandLine -match 'node_modules\\snyk\\bin\\snyk')
  } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    $cleanedItems++
  }

  $cleanupPaths = @(
    (Join-Path $PluginsDest "snyk"),
    (Join-Path $PluginsDest "context7\auth.json"),
    (Join-Path $PluginsDest "exa\auth.json"),
    (Join-Path $env:LOCALAPPDATA "snyk"),
    (Join-Path $HOME ".snyk"),
    (Join-Path $HOME ".config\configstore\snyk.json"),
    (Join-Path $HOME ".config\configstore\snyk.json.lock")
  )
  $npmDir = Join-Path $env:APPDATA "npm"
  $npmMods = Join-Path $npmDir "node_modules"
  foreach ($snykShim in @("snyk", "snyk.cmd", "snyk.ps1")) {
    $cleanupPaths += (Join-Path $npmDir $snykShim)
  }
  $cleanupPaths += (Join-Path $npmMods "snyk")
  if (Test-Path $npmMods) {
    Get-ChildItem -LiteralPath $npmMods -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^\.(snyk|exa-mcp-server|rea-agents)-' } | ForEach-Object {
      $cleanupPaths += $_.FullName
    }
  }
  foreach ($cp in $cleanupPaths) {
    if (Test-Path $cp) {
      Remove-Item -LiteralPath $cp -Recurse -Force -ErrorAction SilentlyContinue
      $cleanedItems++
    }
  }
  $stepSw.Stop()
  $cleanMsg = if ($cleanedItems -gt 0) { "Removed $cleanedItems deprecated Snyk/auth.json artifacts" } else { "Clean state (zero Snyk/auth.json remnants)" }
  Write-StepResult -Status "OK" -Message $cleanMsg -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "-" -Label "Checking REA runtime version..." -StepElapsed $stepSw.Elapsed }
  $targetReaVer = if ($Offline) { "" } else { Get-LatestNpmVersion -PackageName "rea-agents" }
  $installedRea = Get-InstalledReaRuntime -Version $targetReaVer
  $reaVersion = ""
  $reaEntry = ""
  $reaAction = "up to date"

  if ($installedRea -and (-not $Force)) {
    $reaVersion = $installedRea.Version
    $reaEntry = $installedRea.Entry
  } elseif ($Offline) {
    $anyRea = Get-InstalledReaRuntime -Version ""
    if ($anyRea) {
      $reaVersion = $anyRea.Version
      $reaEntry = $anyRea.Entry
      $reaAction = "offline cache"
    } else {
      $globalRea = Join-Path $npmMods "rea-agents\scripts\rea.mjs"
      if (Test-Path $globalRea) {
        $reaEntry = $globalRea
        $reaVersion = Get-KeyFromJsonFile -Path (Join-Path $npmMods "rea-agents\package.json") -Property "version"
        $reaAction = "global fallback"
      } else {
        throw "REA runtime not found offline. Run without -Offline once."
      }
    }
  } else {
    if (-not $targetReaVer) {
      $anyRea = Get-InstalledReaRuntime -Version ""
      if ($anyRea) {
        $reaVersion = $anyRea.Version
        $reaEntry = $anyRea.Entry
        $reaAction = "registry unreachable; cached"
      } else {
        $targetReaVer = "latest"
      }
    }
    if (-not $reaEntry) {
      $reaBase = Join-Path $RuntimesRoot "rea"
      New-Item -ItemType Directory -Force -Path $reaBase | Out-Null
      $stageDir = Join-Path $reaBase (".stage-" + $targetReaVer + "-" + $PID)
      if (Test-Path $stageDir) { Remove-Item -LiteralPath $stageDir -Recurse -Force -ErrorAction SilentlyContinue }
      New-Item -ItemType Directory -Force -Path $stageDir | Out-Null
      $omitFlag = if ($WithFrida) { "" } else { "--omit=optional" }
      $npmCliJs = Join-Path (Split-Path -Parent $NodeCmd) "node_modules\npm\bin\npm-cli.js"
      if (Test-Path $npmCliJs) {
        $npmFile = $NodeCmd
        $npmArgs = "`"$npmCliJs`" install --prefix `"$stageDir`" --no-audit --no-fund --no-save --prefer-offline --loglevel=error $omitFlag rea-agents@$targetReaVer"
      } else {
        $npmFile = $env:ComSpec
        $npmArgs = "/d /s /c `"`"$NpmCmd`" install --prefix `"$stageDir`" --no-audit --no-fund --no-save --prefer-offline --loglevel=error $omitFlag rea-agents@$targetReaVer`""
      }
      $res = Invoke-AsyncCommand -FileName $npmFile -Arguments $npmArgs -Label ("Installing REA v{0} (isolated runtime)..." -f $targetReaVer)
      if ($res.ExitCode -ne 0) {
        Remove-Item -LiteralPath $stageDir -Recurse -Force -ErrorAction SilentlyContinue
        $stepSw.Stop()
        Write-StepResult -Status "FAIL" -Message "Failed installing rea-agents@$targetReaVer" -Seconds $stepSw.Elapsed.TotalSeconds
        $errLines = (($res.StdErr + "`n" + $res.StdOut) -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last 15
        foreach ($el in $errLines) { [Console]::WriteLine("  | $el") }
        exit 1
      }
      $installedVer = Get-KeyFromJsonFile -Path (Join-Path $stageDir "node_modules\rea-agents\package.json") -Property "version"
      if (-not $installedVer) { $installedVer = $targetReaVer }
      $finalDir = Join-Path $reaBase ("v" + $installedVer)
      if (Test-Path $finalDir) {
        $backupDir = Join-Path $reaBase (".old-" + $installedVer + "-" + $PID)
        try {
          Move-Item -LiteralPath $finalDir -Destination $backupDir -Force -ErrorAction Stop
          Move-Item -LiteralPath $stageDir -Destination $finalDir -Force
          Remove-Item -LiteralPath $backupDir -Recurse -Force -ErrorAction SilentlyContinue
        } catch {
          $finalDir = Join-Path $reaBase ("v" + $installedVer + "-" + $PID)
          Move-Item -LiteralPath $stageDir -Destination $finalDir -Force
        }
      } else {
        Move-Item -LiteralPath $stageDir -Destination $finalDir -Force
      }
      $reaVersion = $installedVer
      $reaEntry = Join-Path $finalDir "node_modules\rea-agents\scripts\rea.mjs"
      $reaAction = if ($WithFrida) { "installed with frida" } else { "installed lean (no frida bloat)" }
      Remove-OldReaRuntimes -KeepVersion $reaVersion
    }
  }
  $stepSw.Stop()
  Write-StepResult -Status "OK" -Message ("REA runtime v{0} ({1})" -f $reaVersion, $reaAction) -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "\" -Label "Checking Serena CLI runtime..." -StepElapsed $stepSw.Elapsed }
  $serenaExe = (Get-Command serena -ErrorAction SilentlyContinue).Source
  if (-not $serenaExe) {
    $localSerena = Join-Path $HOME ".local\bin\serena.exe"
    if (Test-Path $localSerena) { $serenaExe = $localSerena }
  }
  $serenaVer = ""
  $serenaAction = "up to date"
  $serenaStatus = "OK"

  if ($UvCmd) {
    $toolListOut = (& $UvCmd tool list 2>$null) -join "`n"
    if ($toolListOut -match 'serena-agent\s+v?([0-9]+\.[0-9]+\.[0-9A-Za-z.-]+)') {
      $serenaVer = $Matches[1]
    }
    $latestSerena = if ($Offline) { "" } else { Get-LatestPyPiVersion -PackageName "serena-agent" }
    if ((-not $serenaExe) -or (-not $serenaVer)) {
      if ($Offline) {
        $serenaStatus = "WARN"
        $serenaAction = "not installed (offline)"
        [void]$script:Warnings.Add("Serena CLI is not installed yet; run without -Offline to install via uv.")
      } else {
        $uvRes = Invoke-AsyncCommand -FileName $UvCmd -Arguments "tool install serena-agent" -Label "Installing serena-agent via uv..."
        if ($uvRes.ExitCode -eq 0) {
          $serenaAction = "installed via PyPI"
          $serenaVer = if ($latestSerena) { $latestSerena } else { "installed" }
          $serenaExe = (Get-Command serena -ErrorAction SilentlyContinue).Source
          if (-not $serenaExe) {
            $localSerena = Join-Path $HOME ".local\bin\serena.exe"
            if (Test-Path $localSerena) { $serenaExe = $localSerena }
          }
        } else {
          $serenaStatus = "WARN"
          $serenaAction = "uv install failed"
          [void]$script:Warnings.Add("Failed to install serena-agent via uv (exit $($uvRes.ExitCode)).")
        }
      }
    } elseif (($Force) -or ($latestSerena -and ($serenaVer -ne $latestSerena))) {
      $uvRes = Invoke-AsyncCommand -FileName $UvCmd -Arguments "tool upgrade serena-agent" -Label ("Upgrading serena-agent to v{0}..." -f $latestSerena)
      if ($uvRes.ExitCode -eq 0) {
        $serenaVer = if ($latestSerena) { $latestSerena } else { $serenaVer }
        $serenaAction = "upgraded via PyPI"
      } else {
        $serenaStatus = "WARN"
        $serenaAction = "kept v$serenaVer (upgrade skipped)"
        [void]$script:Warnings.Add("Serena upgrade returned exit $($uvRes.ExitCode); kept v$serenaVer.")
      }
    }
  } else {
    $serenaStatus = "WARN"
    $serenaAction = "uv not found"
    [void]$script:Warnings.Add("uv is not installed; install uv from https://docs.astral.sh/uv/ for Serena MCP.")
  }
  $stepSw.Stop()
  $serenaVerText = if ($serenaVer) { "v$serenaVer" } else { "missing" }
  Write-StepResult -Status $serenaStatus -Message ("Serena runtime {0} ({1})" -f $serenaVerText, $serenaAction) -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  $pluginDirs = @(Get-ChildItem -LiteralPath $PluginsSrc -Directory | Sort-Object Name)
  $idx = 0
  foreach ($pd in $pluginDirs) {
    $idx++
    if ($IsTty) { Render-LiveBar -Frame $SpinnerFrames[$idx % $SpinnerFrames.Length] -Label ("Mirroring plugin {0}/{1}: {2}" -f $idx, $pluginDirs.Count, $pd.Name) -StepElapsed $stepSw.Elapsed }
    Mirror-PluginDir -Source $pd.FullName -Destination (Join-Path $PluginsDest $pd.Name)
  }
  $stepSw.Stop()
  Write-StepResult -Status "OK" -Message ("Mirrored {0} plugins cleanly (mcp_config.json preserved)" -f $pluginDirs.Count) -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "|" -Label "Writing atomic MCP configurations..." -StepElapsed $stepSw.Elapsed }
  $writtenCount = 0

  $localOfflinePlugins = @("apple-design", "frontend-taste", "telegram-bot-api")
  foreach ($lp in $localOfflinePlugins) {
    $cfg = [ordered]@{
      mcpServers = [ordered]@{
        $lp = [ordered]@{
          command = $NodeCmd
          args    = @((Join-Path $PluginsDest "$lp\mcp\server.mjs"))
        }
      }
    }
    if (Write-Utf8Atomic -Path (Join-Path $PluginsDest "$lp\mcp_config.json") -Content ($cfg | ConvertTo-Json -Depth 6)) { $writtenCount++ }
  }

  $c7Entry = [ordered]@{ serverUrl = "https://mcp.context7.com/mcp" }
  if ($resolvedC7) {
    $c7Entry["headers"] = [ordered]@{ Authorization = "Bearer $resolvedC7" }
  }
  $c7Cfg = [ordered]@{ mcpServers = [ordered]@{ context7 = $c7Entry } }
  if (Write-Utf8Atomic -Path (Join-Path $PluginsDest "context7\mcp_config.json") -Content ($c7Cfg | ConvertTo-Json -Depth 6)) { $writtenCount++ }

  $exaEntry = [ordered]@{ serverUrl = "https://mcp.exa.ai/mcp" }
  if ($resolvedExa) {
    $exaEntry["headers"] = [ordered]@{ "x-api-key" = $resolvedExa }
  }
  $exaCfg = [ordered]@{ mcpServers = [ordered]@{ exa = $exaEntry } }
  if (Write-Utf8Atomic -Path (Join-Path $PluginsDest "exa\mcp_config.json") -Content ($exaCfg | ConvertTo-Json -Depth 6)) { $writtenCount++ }

  $reaCfg = [ordered]@{
    mcpServers = [ordered]@{
      rea = [ordered]@{
        command = $NodeCmd
        args    = @($reaEntry, "mcp")
        env     = [ordered]@{ PATH = "$env:PATH" }
      }
    }
  }
  if (Write-Utf8Atomic -Path (Join-Path $PluginsDest "rea\mcp_config.json") -Content ($reaCfg | ConvertTo-Json -Depth 6)) { $writtenCount++ }

  $serenaCmd = if ($serenaExe) { $serenaExe } else { "serena" }
  $serenaCfg = [ordered]@{
    mcpServers = [ordered]@{
      serena = [ordered]@{
        command = $serenaCmd
        args    = @("start-mcp-server", "--open-web-dashboard", "False")
      }
    }
  }
  if (Write-Utf8Atomic -Path (Join-Path $PluginsDest "serena\mcp_config.json") -Content ($serenaCfg | ConvertTo-Json -Depth 6)) { $writtenCount++ }

  $oauthDir = Split-Path -Parent $OAuthFile
  if ((Test-Path $oauthDir) -and (-not (Test-Path $OAuthFile))) {
    Write-Utf8Atomic -Path $OAuthFile -Content "{}" | Out-Null
  }

  $stepSw.Stop()
  $mcpMsg = if ($writtenCount -gt 0) { "Updated $writtenCount MCP configs atomically" } else { "All 7 MCP configs already up to date (0 writes)" }
  Write-StepResult -Status "OK" -Message $mcpMsg -Seconds $stepSw.Elapsed.TotalSeconds

  $stepSw = [System.Diagnostics.Stopwatch]::StartNew()
  if ($IsTty) { Render-LiveBar -Frame "/" -Label "Verifying deployed plugins & MCP integrity..." -StepElapsed $stepSw.Elapsed }
  $summaryRows = New-Object System.Collections.ArrayList
  $verifyFailures = 0

  foreach ($pd in $pluginDirs) {
    $name = $pd.Name
    $dstDir = Join-Path $PluginsDest $name
    $manifestPath = Join-Path $dstDir "plugin.json"
    $mcpPath = Join-Path $dstDir "mcp_config.json"
    $authPath = Join-Path $dstDir "auth.json"
    $ver = "?"
    $transport = "Skills + Rules"
    $statusLabel = "OK"

    if (Test-Path $manifestPath) {
      try {
        $meta = [System.IO.File]::ReadAllText($manifestPath, $Utf8NoBom) | ConvertFrom-Json
        if ($meta.version) { $ver = "v" + $meta.version }
      } catch {
        $statusLabel = "FAIL"
        $verifyFailures++
      }
    } else {
      $statusLabel = "FAIL"
      $verifyFailures++
    }

    if (Test-Path $authPath) {
      $statusLabel = "FAIL"
      $verifyFailures++
    }

    if (Test-Path $mcpPath) {
      try {
        $mc = [System.IO.File]::ReadAllText($mcpPath, $Utf8NoBom) | ConvertFrom-Json
        $srvProp = @($mc.mcpServers.PSObject.Properties)[0]
        $srv = $srvProp.Value
        if ($srv.serverUrl) {
          $transport = "Remote HTTP"
          if ($name -eq "context7") { $statusLabel = if ($c7State -eq "keyed") { "OK (Keyed)" } else { "OK (OAuth)" } }
          elseif ($name -eq "exa") {
            $statusLabel = switch ($exaState) {
              "keyed"          { "OK (Keyed)" }
              "out_of_credits" { "WARN (402)" }
              "invalid"        { "WARN (401)" }
              default          { "OK (OAuth)" }
            }
          }
        } elseif ($srv.command) {
          $transport = switch ($name) {
            "rea"    { "Versioned Local" }
            "serena" { "Direct CLI (uv)" }
            default  { "Local Offline" }
          }
          $cmdOk = (Test-Path $srv.command) -or [bool](Get-Command $srv.command -ErrorAction SilentlyContinue)
          $arg0 = if ($srv.args -and $srv.args.Count -gt 0) { [string]$srv.args[0] } else { "" }
          $argOk = if ($arg0 -match '^[A-Za-z]:\\') { Test-Path $arg0 } else { $true }
          if (-not ($cmdOk -and $argOk)) {
            $statusLabel = "WARN"
            [void]$script:Warnings.Add("Plugin '$name' command/entrypoint check failed: $($srv.command) $arg0")
          }
        }
      } catch {
        $statusLabel = "FAIL"
        $verifyFailures++
      }
    }

    [void]$summaryRows.Add([pscustomobject]@{
      Plugin    = $name
      Version   = $ver
      Transport = $transport
      Status    = $statusLabel
    })
  }

  if (Test-Path (Join-Path $PluginsDest "snyk")) { $verifyFailures++ }
  $stepSw.Stop()
  if ($verifyFailures -gt 0) {
    Write-StepResult -Status "FAIL" -Message "Verification failed with $verifyFailures error(s)" -Seconds $stepSw.Elapsed.TotalSeconds
    exit 1
  }
  Write-StepResult -Status "OK" -Message ("Verified {0} active plugins (0 errors, 0 auth.json, 0 Snyk)" -f $summaryRows.Count) -Seconds $stepSw.Elapsed.TotalSeconds

  $script:SuiteStopwatch.Stop()
  $sep = "+------------------+---------+------------------+--------------+"
  [Console]::WriteLine("")
  [Console]::WriteLine($sep)
  [Console]::WriteLine("| Plugin           | Version | Transport        | Status       |")
  [Console]::WriteLine($sep)
  foreach ($row in $summaryRows) {
    $line = "| {0,-16} | {1,-7} | {2,-16} | {3,-12} |" -f $row.Plugin, $row.Version, $row.Transport, $row.Status
    if ($row.Status -like "WARN*") {
      Write-ColorSegment -Text ($line + "`n") -Color "Yellow"
    } elseif ($row.Status -like "FAIL*") {
      Write-ColorSegment -Text ($line + "`n") -Color "Red"
    } else {
      [Console]::WriteLine($line)
    }
  }
  [Console]::WriteLine($sep)
  [Console]::WriteLine("")

  if ($script:Warnings.Count -gt 0) {
    foreach ($w in $script:Warnings) {
      Write-ColorSegment -Text "[WARN] " -Color "Yellow"
      [Console]::WriteLine($w)
    }
    [Console]::WriteLine("")
  }

  Write-ColorSegment -Text ("Done in {0:0.0}s. " -f $script:SuiteStopwatch.Elapsed.TotalSeconds) -Color "Green"
  [Console]::WriteLine("Reload Antigravity (Ctrl+R) to activate updated plugins.")
  $global:LASTEXITCODE = 0
} finally {
  Clear-ActiveBarLine
  if ($IsTty) {
    try { [Console]::CursorVisible = $script:OrigCursorVisible } catch {}
  }
  if ($LockStream) {
    try { $LockStream.Close(); $LockStream.Dispose() } catch {}
  }
}
