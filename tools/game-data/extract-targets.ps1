param([Parameter(Mandatory=$true)][string]$Game)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$exe = Join-Path $Game 'Fallout76.exe'
$esm = Join-Path $Game 'Data\SeventySix.esm'
$version = (Get-Item -LiteralPath $exe).VersionInfo.ProductVersion
if ($version -notmatch '^\d+\.\d+\.\d+\.\d+$') { throw 'Expected four-part executable ProductVersion' }
$cache = Join-Path $repo 'knowledge-cache'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
$stamp = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$output = Join-Path $cache "targeted-$version-$stamp.json"
$summary = Join-Path $cache "targeted-$version-$stamp-summary.json"
$targets = @('GLOB:006BE8E3','GLOB:006C20BB','GLOB:006C1FA5','SPEL:0083FE77','SPEL:00527F89','SPEL:00609E53','SPEL:0083FE75','AMMO:001CF27D','AMMO:000CABA3','AMMO:000FD11C')
& py -3 (Join-Path $PSScriptRoot 'acquire.py') extract-targeted --esm $esm --version $version --records @targets --output $output
if ($LASTEXITCODE -ne 0) { throw 'Targeted extraction failed' }
& py -3 (Join-Path $PSScriptRoot 'acquire.py') summary $output --output $summary
if ($LASTEXITCODE -ne 0) { throw 'Summary failed' }
$r = Get-Content -LiteralPath $summary -Raw | ConvertFrom-Json
$r | ConvertTo-Json -Depth 8
if ($r.inputSha256 -ne 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed') {
    Write-Warning 'Different master hash: keep separate from the previous snapshot. Do not merge mechanical inputs across snapshots.'
}
Write-Host "Targeted private evidence: $output"
Write-Host "Summary: $summary"
