$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Utf8NoBom {
  param([string]$Path, [string]$Content)
  [System.IO.File]::WriteAllText($Path, ($Content.TrimEnd("`r", "`n") + "`n"), $Utf8NoBom)
}

function Mirror-PluginDir {
  param([string]$Source, [string]$Destination)
  New-Item -ItemType Directory -Force -Path $Destination | Out-Null
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & robocopy $Source $Destination /MIR /XD __pycache__ /NFL /NDL /NJH /NJS /NP | Out-Null
  $rc = $LASTEXITCODE
  $ErrorActionPreference = $prevPref
  if ($rc -ge 8) {
    throw "robocopy failed mirroring '$Source' to '$Destination' (exit $rc)"
  }
}

$BundleRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$KeysFile = Join-Path $BundleRoot "keys\keys.json"
$PluginsSrc = Join-Path $BundleRoot "plugins"

$GeminiConfig = Join-Path $HOME ".gemini\config"
$PluginsDest = Join-Path $GeminiConfig "plugins"
$SkillsDest = Join-Path $GeminiConfig "skills"
$OAuthFile = Join-Path $HOME ".gemini\antigravity\mcp_oauth_tokens.json"

New-Item -ItemType Directory -Force -Path $PluginsDest, $SkillsDest | Out-Null

$Keys = [ordered]@{
  CONTEXT7_API_KEY = ""
  EXA_API_KEY      = ""
  SNYK_TOKEN       = ""
}

if (Test-Path $KeysFile) {
  try {
    $LoadedKeys = Get-Content $KeysFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($LoadedKeys.CONTEXT7_API_KEY) { $Keys.CONTEXT7_API_KEY = $LoadedKeys.CONTEXT7_API_KEY }
    if ($LoadedKeys.EXA_API_KEY) { $Keys.EXA_API_KEY = $LoadedKeys.EXA_API_KEY }
    if ($LoadedKeys.SNYK_TOKEN) { $Keys.SNYK_TOKEN = $LoadedKeys.SNYK_TOKEN }
  } catch {}
}

if (-not $Keys.CONTEXT7_API_KEY -or $Keys.CONTEXT7_API_KEY -eq "YOUR_CONTEXT7_API_KEY") {
  $ExistingCtx = Join-Path $PluginsDest "context7\mcp_config.json"
  if (Test-Path $ExistingCtx) {
    try {
      $Cfg = Get-Content $ExistingCtx -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($Cfg.mcpServers.context7.env.CONTEXT7_API_KEY) {
        $Keys.CONTEXT7_API_KEY = $Cfg.mcpServers.context7.env.CONTEXT7_API_KEY
      }
    } catch {}
  }
}

if (-not $Keys.EXA_API_KEY -or $Keys.EXA_API_KEY -eq "YOUR_EXA_API_KEY") {
  $ExistingExa = Join-Path $PluginsDest "exa\mcp_config.json"
  if (Test-Path $ExistingExa) {
    try {
      $Cfg = Get-Content $ExistingExa -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($Cfg.mcpServers.exa.env.EXA_API_KEY) {
        $Keys.EXA_API_KEY = $Cfg.mcpServers.exa.env.EXA_API_KEY
      }
    } catch {}
  }
}

if (-not $Keys.SNYK_TOKEN -or $Keys.SNYK_TOKEN -eq "YOUR_SNYK_TOKEN") {
  $ExistingSnyk = Join-Path $PluginsDest "snyk\mcp_config.json"
  if (Test-Path $ExistingSnyk) {
    try {
      $Cfg = Get-Content $ExistingSnyk -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($Cfg.mcpServers.snyk.env.SNYK_TOKEN) {
        $Keys.SNYK_TOKEN = $Cfg.mcpServers.snyk.env.SNYK_TOKEN
      }
    } catch {}
  }
}

Write-Host "[1/5] Checking Remote Repository for Plugin Updates..." -ForegroundColor Cyan
$GitCmd = (Get-Command git -ErrorAction SilentlyContinue).Source
if ($GitCmd -and (Test-Path (Join-Path $BundleRoot ".git"))) {
  Push-Location $BundleRoot
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $HasStash = $false
    $DiffOutput = git status --porcelain 2>&1
    if ($DiffOutput) {
      git stash push -m "pre-update-backup" 2>&1 | Out-Null
      $HasStash = $true
    }
    git pull origin main --rebase
    if ($LASTEXITCODE -ne 0) {
      Write-Host "Warning: Git pull returned exit $LASTEXITCODE; continuing with local bundle." -ForegroundColor Yellow
    }
    if ($HasStash) {
      git stash pop 2>&1 | Out-Null
    }
  } finally {
    $ErrorActionPreference = $prevPref
    Pop-Location
  }
} else {
  Write-Host "Git repository not detected; skipping git pull." -ForegroundColor Yellow
}

if (Test-Path (Split-Path -Parent $KeysFile)) {
  Write-Utf8NoBom -Path $KeysFile -Content ($Keys | ConvertTo-Json -Depth 4)
  if ($GitCmd -and (Test-Path (Join-Path $BundleRoot ".git"))) {
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    git -C $BundleRoot update-index --skip-worktree "keys/keys.json" 2>$null
    $ErrorActionPreference = $prevPref
  }
}

Write-Host "[2/5] Updating Global NPM Packages & Serena Cache to Latest..." -ForegroundColor Cyan
$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
npm install -g @upstash/context7-mcp@latest exa-mcp-server@latest snyk@latest rea-agents@latest
$npmRc = $LASTEXITCODE
$ErrorActionPreference = $prevPref
if ($npmRc -ne 0) {
  throw "npm global update failed with exit code $npmRc"
}

$NodeCmd = (Get-Command node -ErrorAction Stop).Source
$NpxCmd = (Get-Command npx.cmd -ErrorAction SilentlyContinue).Source
if (-not $NpxCmd) { $NpxCmd = (Get-Command npx -ErrorAction Stop).Source }
$UvxCmd = (Get-Command uvx -ErrorAction SilentlyContinue).Source
if ($UvxCmd) {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & $UvxCmd --refresh --from git+https://github.com/oraios/serena serena --help 2>&1 | Out-Null
  $ErrorActionPreference = $prevPref
} else {
  $UvxCmd = "uvx"
}
$NpmRoot = (npm root -g).Trim()

Write-Host "[3/5] Deploying Plugins (clean mirror, isolated skills)..." -ForegroundColor Cyan
Get-ChildItem -Path $PluginsSrc -Directory | ForEach-Object {
  Mirror-PluginDir -Source $_.FullName -Destination (Join-Path $PluginsDest $_.Name)
}

Write-Host "[4/5] Regenerating Platform MCP Configurations & Preserving Keys..." -ForegroundColor Cyan

$AppleDesignConfig = @{
  mcpServers = @{
    "apple-design" = @{
      command = $NodeCmd
      args    = @((Join-Path $PluginsDest "apple-design\mcp\server.mjs"))
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "apple-design\mcp_config.json") -Content ($AppleDesignConfig | ConvertTo-Json -Depth 6)

$TelegramBotApiConfig = @{
  mcpServers = @{
    "telegram-bot-api" = @{
      command = $NodeCmd
      args    = @((Join-Path $PluginsDest "telegram-bot-api\mcp\server.mjs"))
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "telegram-bot-api\mcp_config.json") -Content ($TelegramBotApiConfig | ConvertTo-Json -Depth 6)

$FrontendTasteConfig = @{
  mcpServers = @{
    "frontend-taste" = @{
      command = $NodeCmd
      args    = @((Join-Path $PluginsDest "frontend-taste\mcp\server.mjs"))
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "frontend-taste\mcp_config.json") -Content ($FrontendTasteConfig | ConvertTo-Json -Depth 6)

$CtxEnv = @{}
if ($Keys.CONTEXT7_API_KEY -and $Keys.CONTEXT7_API_KEY -ne "YOUR_CONTEXT7_API_KEY") {
  $CtxEnv["CONTEXT7_API_KEY"] = $Keys.CONTEXT7_API_KEY
}
$CtxConfig = @{
  mcpServers = @{
    context7 = @{
      command = $NodeCmd
      args    = @((Join-Path $NpmRoot "@upstash\context7-mcp\dist\index.js"))
      env     = $CtxEnv
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "context7\mcp_config.json") -Content ($CtxConfig | ConvertTo-Json -Depth 6)

$ExaEnv = @{}
if ($Keys.EXA_API_KEY -and $Keys.EXA_API_KEY -ne "YOUR_EXA_API_KEY") {
  $ExaEnv["EXA_API_KEY"] = $Keys.EXA_API_KEY
}
$ExaEntry = Join-Path $NpmRoot "exa-mcp-server\dist\stdio.cjs"
if (Test-Path $ExaEntry) {
  $ExaConfig = @{
    mcpServers = @{
      exa = @{
        command = $NodeCmd
        args    = @($ExaEntry)
        env     = $ExaEnv
      }
    }
  }
} else {
  $ExaConfig = @{
    mcpServers = @{
      exa = @{
        command = $NpxCmd
        args    = @("-y", "exa-mcp-server")
        env     = $ExaEnv
      }
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "exa\mcp_config.json") -Content ($ExaConfig | ConvertTo-Json -Depth 6)

$ReaConfig = @{
  mcpServers = @{
    rea = @{
      command = $NodeCmd
      args    = @((Join-Path $NpmRoot "rea-agents\scripts\rea.mjs"), "mcp")
      env     = @{
        PATH = "$env:PATH"
      }
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "rea\mcp_config.json") -Content ($ReaConfig | ConvertTo-Json -Depth 6)

$SerenaConfig = @{
  mcpServers = @{
    serena = @{
      command = $UvxCmd
      args    = @("--from", "git+https://github.com/oraios/serena", "serena", "start-mcp-server", "--open-web-dashboard", "False")
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "serena\mcp_config.json") -Content ($SerenaConfig | ConvertTo-Json -Depth 6)

$SnykEnv = @{}
if ($Keys.SNYK_TOKEN -and $Keys.SNYK_TOKEN -ne "YOUR_SNYK_TOKEN") {
  $SnykEnv["SNYK_TOKEN"] = $Keys.SNYK_TOKEN
}
$SnykConfig = @{
  mcpServers = @{
    snyk = @{
      command = $NodeCmd
      args    = @((Join-Path $NpmRoot "snyk\bin\snyk"), "mcp", "--disable-trust")
      env     = $SnykEnv
    }
  }
}
Write-Utf8NoBom -Path (Join-Path $PluginsDest "snyk\mcp_config.json") -Content ($SnykConfig | ConvertTo-Json -Depth 6)

if ($Keys.SNYK_TOKEN -and $Keys.SNYK_TOKEN -ne "YOUR_SNYK_TOKEN") {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & $NodeCmd (Join-Path $NpmRoot "snyk\bin\snyk") auth $Keys.SNYK_TOKEN | Out-Null
  $ErrorActionPreference = $prevPref
}

$OAuthDir = Split-Path -Parent $OAuthFile
if ((Test-Path $OAuthDir) -and (-not (Test-Path $OAuthFile))) {
  Write-Utf8NoBom -Path $OAuthFile -Content "{}"
}

Write-Host "[5/5] All 10 Antigravity Plugins Updated Successfully!" -ForegroundColor Green

Get-ChildItem -Path $PluginsDest -Directory | ForEach-Object {
  $Manifest = Join-Path $_.FullName "plugin.json"
  if (Test-Path $Manifest) {
    try {
      $Meta = Get-Content $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json
      $Name = if ($Meta.displayName) { $Meta.displayName } else { $Meta.name }
      $Ver = if ($Meta.version) { "v$($Meta.version)" } else { "active" }
      Write-Host "  -> $($Name): $($Ver)" -ForegroundColor White
    } catch {}
  }
}
