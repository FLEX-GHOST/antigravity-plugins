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
  $LoadedKeys = Get-Content $KeysFile -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($LoadedKeys.CONTEXT7_API_KEY) { $Keys.CONTEXT7_API_KEY = $LoadedKeys.CONTEXT7_API_KEY }
  if ($LoadedKeys.EXA_API_KEY) { $Keys.EXA_API_KEY = $LoadedKeys.EXA_API_KEY }
  if ($LoadedKeys.SNYK_TOKEN) { $Keys.SNYK_TOKEN = $LoadedKeys.SNYK_TOKEN }
  Write-Utf8NoBom -Path $KeysFile -Content ($Keys | ConvertTo-Json -Depth 4)
  if ((Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $BundleRoot ".git"))) {
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    git -C $BundleRoot update-index --skip-worktree "keys/keys.json" 2>$null
    $ErrorActionPreference = $prevPref
  }
}

Write-Host "[1/5] Checking & Installing Global Packages..." -ForegroundColor Cyan
$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
npm install -g @upstash/context7-mcp exa-mcp-server snyk rea-agents
$npmRc = $LASTEXITCODE
$ErrorActionPreference = $prevPref
if ($npmRc -ne 0) {
  throw "npm global install failed with exit code $npmRc"
}

$NodeCmd = (Get-Command node -ErrorAction Stop).Source
$NpxCmd = (Get-Command npx.cmd -ErrorAction SilentlyContinue).Source
if (-not $NpxCmd) { $NpxCmd = (Get-Command npx -ErrorAction Stop).Source }
$UvxCmd = (Get-Command uvx -ErrorAction SilentlyContinue).Source
if (-not $UvxCmd) { $UvxCmd = "uvx" }
$NpmRoot = (npm root -g).Trim()

Write-Host "[2/5] Deploying Plugins (clean mirror, isolated skills)..." -ForegroundColor Cyan
Get-ChildItem -Path $PluginsSrc -Directory | ForEach-Object {
  Mirror-PluginDir -Source $_.FullName -Destination (Join-Path $PluginsDest $_.Name)
}

Write-Host "[3/5] Generating Platform MCP Configurations & Injecting Isolated Keys..." -ForegroundColor Cyan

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
  Write-Host "[4/5] Authenticating Snyk CLI..." -ForegroundColor Cyan
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & $NodeCmd (Join-Path $NpmRoot "snyk\bin\snyk") auth $Keys.SNYK_TOKEN | Out-Null
  $ErrorActionPreference = $prevPref
}

$OAuthDir = Split-Path -Parent $OAuthFile
if ((Test-Path $OAuthDir) -and (-not (Test-Path $OAuthFile))) {
  Write-Utf8NoBom -Path $OAuthFile -Content "{}"
}

Write-Host "[5/5] All 10 Antigravity Plugins Installed Successfully!" -ForegroundColor Green
