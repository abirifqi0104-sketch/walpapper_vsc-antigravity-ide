param(
  [ValidateSet('install', 'verify', 'status', 'restore', 'uninstall')]
  [string]$Action = 'install',
  [ValidateSet('antigravity', 'vscode', 'vscode-insiders', 'all')]
  [string]$Target = 'antigravity',
  [string]$IdePath = '',
  [switch]$IncludeAgent
)

$ErrorActionPreference = 'Stop'
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Manager = Join-Path $ScriptDir 'manage-ide-wallpapers.cjs'

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Error 'Node.js 18+ is required. Install from https://nodejs.org and try again.'
  exit 1
}

$argsList = @($Manager, $Action, '--target', $Target)
if ($IdePath) { $argsList += $IdePath }
if ($IncludeAgent) { $argsList += '--include-agent' }

& node @argsList
exit $LASTEXITCODE
