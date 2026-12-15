param([Parameter(Mandatory=$true)][string]$Game,
      [string]$Cache)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not $Cache) { $Cache = Join-Path $repo 'knowledge-cache' }
$version = (Get-Item -LiteralPath (Join-Path $Game 'Fallout76.exe')).VersionInfo.ProductVersion
if ($version -ne '1.7.28.16') { throw 'Client version differs from pinned snapshot; do not mix patches.' }
$stamp = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$output = Join-Path $Cache "10mm-recipes-$version-$stamp.json"
& py -3 (Join-Path $PSScriptRoot 'reference_legality.py') $Cache --extract (Join-Path $Game 'Data\SeventySix.esm') --version $version --output $output
if ($LASTEXITCODE -ne 0) { throw 'Targeted recipe acquisition failed' }
Write-Host "Return this targeted evidence file: $output"

$deps = Join-Path $Cache "10mm-dependencies-$version-$stamp.json"
$targets = @('AMMO:0001F276','AMMO:004709B2','PROJ:003E0B77','PROJ:001F1C3C','AVIF:00058D36')
& py -3 (Join-Path $PSScriptRoot 'acquire.py') extract-targeted --esm (Join-Path $Game 'Data\SeventySix.esm') --version $version --expected-sha256 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed' --records @targets --output $deps
if ($LASTEXITCODE -ne 0) { throw 'Targeted dependency acquisition failed' }
Write-Host "Return this exact dependency file as well: $deps"
