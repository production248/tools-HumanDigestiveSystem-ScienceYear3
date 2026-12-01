param([string]$OutputRoot='',[switch]$ExportTrimaps,[string]$MaskRoot='scripts/eating-masks',[ValidateSet('All','Static','Frames')][string]$Only='All')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
if(-not ('EatingMatte' -as [type])){Add-Type -ReferencedAssemblies System.Drawing -Path (Join-Path $PSScriptRoot 'eating-matte.cs')}
$projectRoot=Split-Path -Parent $PSScriptRoot
$assetRoot=Join-Path $projectRoot 'assets/eating-behaviour'
if(-not $OutputRoot){$OutputRoot=$assetRoot}
if(-not [IO.Path]::IsPathRooted($OutputRoot)){$OutputRoot=Join-Path $projectRoot $OutputRoot}
$config=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'eating-matte-config.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$maskManifest=if($MaskRoot -and (Test-Path -LiteralPath (Join-Path (Join-Path $projectRoot $MaskRoot) 'manifest.json'))){Get-Content -LiteralPath (Join-Path (Join-Path $projectRoot $MaskRoot) 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json}else{$null}
$report=@()
function Convert-Polygons($value){
  if(-not $value){return ,([int[][]]@())}
  if($value[0] -is [int] -or $value[0] -is [long]){return ,([int[][]](,([int[]]$value)))}
  return ,([int[][]]@($value | ForEach-Object { ,([int[]]$_) }))
}
foreach($asset in $config){
  if($Only -eq 'Static' -and -not $asset.id.EndsWith('-static')){continue}
  if($Only -eq 'Frames' -and $asset.id.EndsWith('-static')){continue}
  $outputPath=Join-Path $OutputRoot $asset.output
  New-Item -ItemType Directory -Path (Split-Path -Parent $outputPath) -Force | Out-Null
  $diagnostic=if($ExportTrimaps){Join-Path $OutputRoot $asset.id}else{''}
  $mask=if($MaskRoot){Join-Path (Join-Path $projectRoot $MaskRoot) "$($asset.id).png"}else{''}
  if($mask -and -not (Test-Path -LiteralPath $mask -PathType Leaf)){throw "Missing foreground mask: $mask"}
  if($maskManifest){
    $record=$maskManifest.assets | Where-Object id -eq $asset.id
    if((Get-FileHash -LiteralPath (Join-Path $assetRoot $asset.source) -Algorithm SHA256).Hash.ToLower() -ne $record.sourceSHA256){throw "Source image changed; regenerate mask for $($asset.id)"}
    if((Get-FileHash -LiteralPath $mask -Algorithm SHA256).Hash.ToLower() -ne $record.maskSHA256){throw "Mask changed; update reviewed mask manifest for $($asset.id)"}
  }
  $stats=[EatingMatte]::Process((Join-Path $assetRoot $asset.source),$outputPath,[int[]]$asset.crop,[int[]]$asset.offset,$asset.units,$asset.behaviour,$asset.id.EndsWith('-static'),(Convert-Polygons $asset.shoes),(Convert-Polygons $asset.foregroundPolygons),(Convert-Polygons $asset.backgroundPolygons),[int[]]$asset.backgroundSeeds,$mask,$diagnostic) | ConvertFrom-Json
  $report+=@{id=$asset.id;source=$asset.source;output=$asset.output;crop=$asset.crop;offset=$asset.offset;stats=$stats}
  if($asset.id.EndsWith('-static')){
    $legacyManifest=Get-Content -LiteralPath (Join-Path $assetRoot 'processed/manifest.json') -Encoding UTF8 -Raw | ConvertFrom-Json
    $character=$legacyManifest.characters | Where-Object id -eq $asset.behaviour
    [string[]]$parts=@($character.parts | ForEach-Object {Join-Path (Join-Path $OutputRoot 'processed') "$($asset.behaviour)-$($_.id).png"})
    [int[][]]$polygons=@($character.parts | ForEach-Object {,([int[]]$_.polygon)})
    [EatingMatte]::Derivatives($outputPath,(Join-Path (Join-Path $OutputRoot 'processed') "$($asset.behaviour)-body.png"),$parts,$polygons,(Join-Path (Join-Path $OutputRoot 'processed') "$($asset.behaviour)-thumb.png"),[int[]]$asset.thumbnailBounds)
  }
  Write-Output "Prepared $($asset.id): $($stats.refinedPixels) edge pixels refined"
}
$reportPath=Join-Path $OutputRoot 'matte-report.json'
if(Test-Path -LiteralPath $reportPath){$existing=Get-Content -LiteralPath $reportPath -Encoding UTF8 -Raw | ConvertFrom-Json;$processedIds=@($report | ForEach-Object id);$report=@($existing | Where-Object {$_.id -notin $processedIds})+$report}
$report | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $reportPath -Encoding UTF8
