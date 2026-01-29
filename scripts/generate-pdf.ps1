$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir

$mdFiles = Get-ChildItem -Path $repoRoot -Recurse -File -Filter *.md |
  Where-Object {
    $_.FullName -notmatch 'node_modules' -and
    $_.FullName -notmatch '\\dist\\' -and
    $_.FullName -notmatch '\\scripts\\' -and
    $_.FullName -notmatch '\\temp\\'
  } |
  Sort-Object FullName

$temp = Join-Path $env:TEMP "react-mastery-combined.md"
"# React Mastery Curriculum" | Set-Content -Path $temp -Encoding UTF8
foreach ($f in $mdFiles) {
  Add-Content -Path $temp -Value "`n`n---`n# $($f.BaseName)`n"
  Get-Content -Path $f.FullName -Raw | Add-Content -Path $temp
}

$dist = Join-Path $repoRoot "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null
$targetMd = Join-Path $dist "React-Mastery-Curriculum.md"
Copy-Item -Force $temp $targetMd
npx md-to-pdf $targetMd
