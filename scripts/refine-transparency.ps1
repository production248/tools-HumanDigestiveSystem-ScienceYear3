$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -Path (Join-Path $PSScriptRoot 'transparency-refine.cs')
Add-Type -ReferencedAssemblies System.Drawing -Path (Join-Path $PSScriptRoot 'eating-matte.cs')
$root=Split-Path -Parent $PSScriptRoot
$masks=Get-Content (Join-Path $PSScriptRoot 'food-masks.json') -Raw | ConvertFrom-Json
$rows=@('grape','biscuit','rice');$forms=@('whole','fragments','bolus','mixture','residue');$xs=@(40,302,580,849,1150);$ws=@(200,228,210,236,180);$ys=@(32,282,540);$hs=@(203,208,195)
for($r=0;$r -lt 3;$r++){for($c=0;$c -lt 5;$c++){
 $id="$($rows[$r])-$($forms[$c])";$value=$masks.$id
 [int[][]]$polys=@()
 if($value){if($value[0] -is [int] -or $value[0] -is [long]){$polys=,([int[]]$value)}else{$polys=@($value | ForEach-Object { ,([int[]]$_) })}}
 [TransparencyRefine]::Food((Join-Path $root 'assets/source/digestive-food-stages-asset-sheet.jpg'),(Join-Path $root "assets/food/$id.png"),[int[]]@($xs[$c],$ys[$r],$ws[$c],$hs[$r]),$polys,($r -eq 2))
 Write-Output "Refined food: $id"
}}
$assetRoot=Join-Path $root 'assets/eating-behaviour'
$config=Get-Content (Join-Path $PSScriptRoot 'eating-matte-config.json') -Encoding UTF8 -Raw | ConvertFrom-Json
$manifest=Get-Content (Join-Path $assetRoot 'processed/manifest.json') -Encoding UTF8 -Raw | ConvertFrom-Json
foreach($asset in $config){
 $path=Join-Path $assetRoot $asset.output;$count=[TransparencyRefine]::Actor($path);Write-Output "Refined $($asset.id): $count boundary/speck pixels"
 if($asset.id.EndsWith('-static')){
  $character=$manifest.characters | Where-Object id -eq $asset.behaviour
  [string[]]$parts=@($character.parts | ForEach-Object {Join-Path $assetRoot "processed/$($asset.behaviour)-$($_.id).png"})
  [int[][]]$polygons=@($character.parts | ForEach-Object {,([int[]]$_.polygon)})
  [EatingMatte]::Derivatives($path,(Join-Path $assetRoot "processed/$($asset.behaviour)-body.png"),$parts,$polygons,(Join-Path $assetRoot "processed/$($asset.behaviour)-thumb.png"),[int[]]$asset.thumbnailBounds)
 }
}
