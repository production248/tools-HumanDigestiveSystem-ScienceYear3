param([string]$AssetRoot='assets/eating-behaviour',[string]$ReviewRoot='test-results/matte-review',[switch]$FramesOnly)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot=Split-Path -Parent $PSScriptRoot
$config=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'eating-matte-config.json') -Encoding UTF8 -Raw | ConvertFrom-Json
if($FramesOnly){$config=@($config | Where-Object {-not $_.id.EndsWith('-static')})}
$assetPath=Join-Path $projectRoot $AssetRoot
$reviewPath=Join-Path $projectRoot $ReviewRoot
New-Item -ItemType Directory -Path $reviewPath -Force | Out-Null
$canteen=[Drawing.Bitmap]::new((Join-Path $projectRoot 'assets/eating-behaviour/eating-behaviour-canteen-background.jpg'))
$font=[Drawing.Font]::new('Arial',14)
foreach($behaviour in @('normal','fast','talking','running','jumping')){
  $contact=[Drawing.Bitmap]::new(1200,1900)
  $cg=[Drawing.Graphics]::FromImage($contact)
  $cg.Clear([Drawing.Color]::FromArgb(244,232,208));$row=0
  foreach($asset in @($config | Where-Object behaviour -eq $behaviour)){
    $actor=[Drawing.Bitmap]::new((Join-Path $assetPath $asset.output));$column=0
    foreach($background in @('dark','colour','canteen')){
      $canvas=[Drawing.Bitmap]::new($actor.Width,$actor.Height)
      $g=[Drawing.Graphics]::FromImage($canvas)
      if($background -eq 'dark'){$g.Clear([Drawing.Color]::FromArgb(23,35,52))}
      elseif($background -eq 'colour'){$brush=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Rectangle]::new(0,0,$actor.Width,$actor.Height),[Drawing.Color]::FromArgb(198,30,127),[Drawing.Color]::FromArgb(17,159,174),25);$g.FillRectangle($brush,0,0,$actor.Width,$actor.Height);$brush.Dispose()}
      else{$g.DrawImage($canteen,[Drawing.Rectangle]::new(0,0,$actor.Width,$actor.Height))}
      $g.DrawImageUnscaled($actor,0,0);$g.Dispose()
      $canvas.Save((Join-Path $reviewPath "$($asset.id)-$background.png"),[Drawing.Imaging.ImageFormat]::Png)
      $cg.DrawImage($canvas,[Drawing.Rectangle]::new($column*400,$row*380+25,400,350),[Drawing.Rectangle]::new([int]($actor.Width*.16),0,[int]($actor.Width*.68),$actor.Height),[Drawing.GraphicsUnit]::Pixel)
      $cg.DrawString("$($asset.id) / $background",$font,[Drawing.Brushes]::SaddleBrown,$column*400+7,$row*380+3)
      $canvas.Dispose();$column++
    }
    $actor.Dispose();$row++
  }
  $contact.Save((Join-Path $reviewPath "$behaviour-contact.png"),[Drawing.Imaging.ImageFormat]::Png);$cg.Dispose();$contact.Dispose()
}
$canteen.Dispose();$font.Dispose()
Write-Output "Rendered $($config.Count) assets on three backgrounds: $($config.Count*3) full-resolution composites and five contact sheets."
