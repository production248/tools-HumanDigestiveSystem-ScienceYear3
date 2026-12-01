Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Collections.Generic;
public static class DigestiveAssets {
  public static void Extract(string source, string target, int x, int y, int w, int h, bool rice) {
    using (var sheet = new Bitmap(source))
    using (var cut = sheet.Clone(new Rectangle(x,y,w,h), PixelFormat.Format32bppArgb)) {
      var exterior = new bool[w*h];
      var q = new Queue<int>();
      Action<int,int> push = (a,b) => {
        if(a<0||b<0||a>=w||b>=h) return;
        int i=b*w+a; if(exterior[i]) return;
        Color c=cut.GetPixel(a,b);
        // Only flood nearly white pixels connected to the outside. Interior
        // highlights, disconnected crumbs and pale rice remain opaque.
        int min=Math.Min(c.R,Math.Min(c.G,c.B)),max=Math.Max(c.R,Math.Max(c.G,c.B));
        // Neutral cast shadows are background too. Rice uses a much tighter
        // chroma tolerance; never apply the coloured-food rule to white rice.
        bool background=min>=246 || (max-min<(rice?4:12) && min>165);
        if(!background) return;
        // Hand-calibrated whole-rice silhouette protects its white highlights.
        if(rice && x==40 && y==540 && InsideRice(a+x,b+y)) return;
        exterior[i]=true; q.Enqueue(i);
      };
      for(int a=0;a<w;a++){push(a,0);push(a,h-1);}
      for(int b=0;b<h;b++){push(0,b);push(w-1,b);}
      while(q.Count>0){int i=q.Dequeue(), a=i%w,b=i/w;push(a-1,b);push(a+1,b);push(a,b-1);push(a,b+1);}
      for(int b=0;b<h;b++) for(int a=0;a<w;a++) {
        Color c=cut.GetPixel(a,b);
        if(exterior[b*w+a]) cut.SetPixel(a,b,Color.Transparent);
        else if(a>0&&a<w-1&&b>0&&b<h-1 && (exterior[b*w+a-1]||exterior[b*w+a+1]||exterior[(b-1)*w+a]||exterior[(b+1)*w+a])) {
          int low=Math.Min(c.R,Math.Min(c.G,c.B));
          if(low>225) cut.SetPixel(a,b,Color.FromArgb(Math.Max(70,255-(low-225)*7),c));
        }
      }
      using(var output=new Bitmap(256,256,PixelFormat.Format32bppArgb))
      using(var g=Graphics.FromImage(output)) {
        g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
        float scale=232f/Math.Max(w,h);
        g.DrawImage(cut,(256-w*scale)/2,(256-h*scale)/2,w*scale,h*scale);
        output.Save(target,ImageFormat.Png);
      }
    }
  }
  static bool InsideRice(int x,int y) {
    int[] px={60,70,75,86,101,110,122,137,150,162,166,181,181,202,205,212,206,214,207,194,177,162,140,125,106,98,78,77,68};
    int[] py={639,622,600,587,584,572,576,570,577,573,581,585,598,602,620,638,650,660,674,686,687,699,702,698,697,689,689,673,664};
    bool inside=false;int j=px.Length-1;
    for(int i=0;i<px.Length;j=i++) if((py[i]>y)!=(py[j]>y) && x<(double)(px[j]-px[i])*(y-py[i])/(py[j]-py[i])+px[i]) inside=!inside;
    return inside;
  }
}
'@
$root = Split-Path -Parent $PSScriptRoot
$foodSheet = Join-Path $root 'assets/source/digestive-food-stages-asset-sheet.jpg'
$rows = @('grape','biscuit','rice')
$forms = @('whole','fragments','bolus','mixture','residue')
$xs = @(40,302,580,849,1150)
$ws = @(200,228,210,236,180)
$ys = @(32,282,540)
$hs = @(203,208,195)
for($r=0;$r -lt 3;$r++) {
  for($c=0;$c -lt 5;$c++) {
    $out = Join-Path $root "assets/food/$($rows[$r])-$($forms[$c]).png"
    [DigestiveAssets]::Extract($foodSheet,$out,$xs[$c],$ys[$r],$ws[$c],$hs[$r],($r -eq 2))
  }
}
$source = [System.Drawing.Bitmap]::new((Join-Path $root 'assets/source/digestive-system-overview.jpg'))
$crop = $source.Clone([System.Drawing.Rectangle]::new(480,20,420,725),[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$crop.Save((Join-Path $root 'assets/anatomy/overview.jpg'),[System.Drawing.Imaging.ImageFormat]::Jpeg)
$crop.Dispose()
$source.Dispose()
Copy-Item (Join-Path $root 'assets/source/digestive-science-lab-background.jpg') (Join-Path $root 'assets/backgrounds/lab.jpg')
Write-Output 'Prepared 15 transparent food sprites, overview crop and laboratory background; originals retained.'
