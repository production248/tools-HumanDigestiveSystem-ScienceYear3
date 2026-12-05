param([string]$ReviewRoot='test-results/transparency-audit')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Split-Path -Parent $PSScriptRoot
$review=Join-Path $root $ReviewRoot
New-Item -ItemType Directory -Force $review | Out-Null
$files=@(Get-ChildItem (Join-Path $root 'assets') -Recurse -File | Where-Object Extension -match '^\.(png|jpe?g|webp)$')+@(Get-Item (Join-Path $root 'edcloud-app-icon.png'))
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;
public class AlphaAudit {
 public static int[] Scan(string path){using(var b=new Bitmap(path))using(var a=new Bitmap(b.Width,b.Height,PixelFormat.Format32bppArgb)){
 using(var g=Graphics.FromImage(a))g.DrawImage(b,new Rectangle(0,0,a.Width,a.Height),new Rectangle(0,0,b.Width,b.Height),GraphicsUnit.Pixel);var d=a.LockBits(new Rectangle(0,0,a.Width,a.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);var p=new byte[a.Width*a.Height*4];Marshal.Copy(d.Scan0,p,0,p.Length);a.UnlockBits(d);int clear=0,soft=0,opaque=0;for(int k=3;k<p.Length;k+=4){if(p[k]==0)clear++;else if(p[k]==255)opaque++;else soft++;}return new[]{a.Width,a.Height,clear,soft,opaque};}}
}
'@
$records=@();$groups=@{}
foreach($file in $files){
 $path=$file.FullName.Substring($root.Length+1).Replace('\','/')
 $scan=[AlphaAudit]::Scan($file.FullName)
 $bytes=[IO.File]::ReadAllBytes($file.FullName);$format=if($bytes[0] -eq 137 -and $bytes[1] -eq 80){'PNG'}elseif($bytes[0] -eq 255 -and $bytes[1] -eq 216){'JPEG'}elseif([Text.Encoding]::ASCII.GetString($bytes,8,4) -eq 'WEBP'){'WebP'}else{'unknown'}
 $kind=if($path -match '/source/|spritesheet|eating-behaviour/[^/]+\.jpg$'){'original-or-scene'}elseif($path -match '/food/|/frames/|/processed/|ui-icons/'){ 'cutout' }else{'clinical-panel-or-background-or-brand'}
 $records+=@{path=$path;kind=$kind;format=$format;width=$scan[0];height=$scan[1];transparent=$scan[2];partial=$scan[3];opaque=$scan[4];sha256=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLower()}
 if($kind -ne 'cutout'){continue}
 $group=if($path -match '/food/([^/-]+)'){'food-'+$Matches[1]}elseif($path -match '/frames/([^/-]+)'){ 'frames-'+$Matches[1] }elseif($path -match '/processed/([^/.-]+)'){ 'processed-'+$Matches[1] }else{'icons'}
 if(-not $groups.ContainsKey($group)){$groups[$group]=@()};$groups[$group]+=$file
}
$canteen=[Drawing.Bitmap]::new((Join-Path $root 'assets/eating-behaviour/eating-behaviour-canteen-background.jpg'))
$lab=[Drawing.Bitmap]::new((Join-Path $root 'assets/backgrounds/lab.jpg'))
$font=[Drawing.Font]::new('Arial',9)
foreach($key in $groups.Keys){
 $list=$groups[$key];$sheet=[Drawing.Bitmap]::new(1440,($list.Count*230));$g=[Drawing.Graphics]::FromImage($sheet);$g.InterpolationMode='HighQualityBicubic';$g.Clear([Drawing.Color]::Beige);$row=0
 foreach($file in $list){$b=[Drawing.Bitmap]::new($file.FullName)
  for($col=0;$col -lt 6;$col++){
   $x=$col*240;$y=$row*230+22;$rect=[Drawing.Rectangle]::new($x,$y,240,208)
   if($col -eq 4){for($cy=0;$cy -lt 208;$cy+=16){for($cx=0;$cx -lt 240;$cx+=16){$brush=if((($cx/16+$cy/16)%2)-eq 0){[Drawing.Brushes]::White}else{[Drawing.Brushes]::LightGray};$g.FillRectangle($brush,($x+$cx),($y+$cy),16,[Math]::Min(16,208-$cy))}}}
   elseif($col -eq 5){$background=if($key.StartsWith('food-')){$lab}else{$canteen};$g.DrawImage($background,$rect)}
   else{$color=@([Drawing.Color]::Black,[Drawing.Color]::FromArgb(61,27,13),[Drawing.Color]::White,[Drawing.Color]::FromArgb(10,75,45))[$col];$brush=[Drawing.SolidBrush]::new($color);$g.FillRectangle($brush,$rect);$brush.Dispose()}
   $scale=[Math]::Min(236.0/$b.Width,202.0/$b.Height);$w=$b.Width*$scale;$h=$b.Height*$scale
   $g.DrawImage($b,[Drawing.RectangleF]::new(($x+(240-$w)/2),($y+(208-$h)/2),$w,$h),[Drawing.RectangleF]::new(0,0,$b.Width,$b.Height),[Drawing.GraphicsUnit]::Pixel)
   $label=@('black','brown','white','green','checker','scene')[$col];$g.DrawString("$($file.BaseName) / $label",$font,[Drawing.Brushes]::Black,$x,($y-19))
  };$b.Dispose();$row++
 }
 $sheet.Save((Join-Path $review "$key.png"),[Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$sheet.Dispose()
}
$canteen.Dispose();$lab.Dispose();$font.Dispose()
$records | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $review 'inventory.json') -Encoding UTF8
Write-Output "Audited $($records.Count) images; $(@($records|Where-Object kind -eq cutout).Count) cutouts composited on six backgrounds."
