$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$baseline=Get-Content -LiteralPath tests/eating-matte-baseline.json -Encoding UTF8 -Raw | ConvertFrom-Json
foreach($entry in $baseline.PSObject.Properties){if((Get-FileHash -LiteralPath $entry.Name -Algorithm SHA256).Hash.ToLower() -ne $entry.Value){throw "Runtime or layout changed: $($entry.Name)"}}
$config=Get-Content -LiteralPath scripts/eating-matte-config.json -Encoding UTF8 -Raw | ConvertFrom-Json
$probes=Get-Content -LiteralPath tests/eating-matte-probes.json -Encoding UTF8 -Raw | ConvertFrom-Json
$observations=@();$failures=@()
foreach($asset in $config){
  $image=[Drawing.Bitmap]::new((Join-Path $projectRoot "assets/eating-behaviour/$($asset.output)"))
  $source=[Drawing.Bitmap]::new((Join-Path $projectRoot "assets/eating-behaviour/$($asset.source)"))
  if($image.Width -ne $asset.crop[2] -or $image.Height -ne $asset.crop[3]){throw "Canvas changed: $($asset.id)"}
  $samples=$probes | Where-Object id -eq $asset.id
  foreach($kind in @('background','foreground')){
    $points=$samples.$kind;if($points[0] -is [int] -or $points[0] -is [long]){$points=,@($points)}
    foreach($point in $points){
      $x=$point[0]*$asset.units;$y=$point[1]*$asset.units
      $pixel=$image.GetPixel(($x+$asset.offset[0]),($y+$asset.offset[1]))
      $original=$source.GetPixel(($x+$asset.crop[0]),($y+$asset.crop[1]))
      $delta=[Math]::Max([Math]::Abs([int]$pixel.R-$original.R),[Math]::Max([Math]::Abs([int]$pixel.G-$original.G),[Math]::Abs([int]$pixel.B-$original.B)))
      $passed=if($kind -eq 'background'){$pixel.A -le 15}else{$pixel.A -ge 245 -and $delta -le 8}
      $observation=@{asset=$asset.id;kind=$kind;point=$point;alpha=[int]$pixel.A;sourceRGB=@([int]$original.R,[int]$original.G,[int]$original.B);rgbDelta=$delta;passed=$passed}
      $observations+=$observation;if(-not $passed){$failures+=$observation}
    }
  }
  $source.Dispose();$image.Dispose()
}
$reviewFiles=@(Get-ChildItem -LiteralPath test-results/matte-review -File | Where-Object {$_.Name -match '-(dark|colour|canteen)\.png$'})
if($reviewFiles.Count -ne 75){throw 'Expected all 25 assets on all three backgrounds'}
$result=@{runtimeHashesUnchanged=$true;assets=25;backgroundComposites=$reviewFiles.Count;samples=$observations;failed=$failures.Count}
$result | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath test-results/eating-matte-results.json -Encoding UTF8
if($failures.Count){$failures|ConvertTo-Json -Depth 8;throw "$($failures.Count) material/gap probes failed"}
Write-Output "PASS: 25 unchanged canvases; $($observations.Count) explicit internal-gap/material probes; 75 background composites; all runtime/layout/audio/branding/auth hashes unchanged."
