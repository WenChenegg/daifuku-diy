# Run from any folder. Stop the site with Ctrl+C.
param([int]$Port = 3006)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$nextEntry = Join-Path $PSScriptRoot 'node_modules/next/dist/bin/next'
if (-not (Test-Path -LiteralPath $nextEntry)) {
  Write-Host 'Install dependencies first: npm ci'
  exit 1
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.next/BUILD_ID'))) {
  & node $nextEntry build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
& node $nextEntry start --hostname 127.0.0.1 --port $Port
exit $LASTEXITCODE
