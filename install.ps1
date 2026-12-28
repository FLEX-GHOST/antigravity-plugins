param(
  [string]$ExaKey = "",
  [string]$Context7Key = "",
  [switch]$ClearKeys,
  [switch]$Force,
  [switch]$WithFrida,
  [switch]$Offline,
  [switch]$Plain
)

$ErrorActionPreference = "Stop"
$Manager = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "scripts\suite-manager.ps1"
& $Manager -Mode "install" -ExaKey $ExaKey -Context7Key $Context7Key -ClearKeys:$ClearKeys -Force:$Force -WithFrida:$WithFrida -Offline:$Offline -Plain:$Plain
exit $LASTEXITCODE
