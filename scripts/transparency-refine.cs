using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;using System.Collections.Generic;
// Offline repair only. Work on semantic masks and their narrow boundary bands;
// never globally delete white pixels or change a canvas/anchor.
public static class TransparencyRefine {
 static byte[] Read(Bitmap b){var d=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);var p=new byte[b.Width*b.Height*4];Marshal.Copy(d.Scan0,p,0,p.Length);b.UnlockBits(d);return p;}
 static void Save(byte[] p,int w,int h,string path){using(var b=new Bitmap(w,h,PixelFormat.Format32bppArgb)){var d=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(p,0,d.Scan0,p.Length);b.UnlockBits(d);b.Save(path,ImageFormat.Png);}}
 static bool Inside(double x,double y,int[] poly){bool a=false;int j=poly.Length/2-1;for(int i=0;i<poly.Length/2;j=i++)if((poly[2*i+1]>y)!=(poly[2*j+1]>y)&&x<(poly[2*j]-poly[2*i])*(y-poly[2*i+1])/(double)(poly[2*j+1]-poly[2*i+1])+poly[2*i])a=!a;return a;}
 public static void Food(string source,string output,int[] crop,int[][] contours,bool rice){
  if(contours==null)contours=new int[0][];
  using(var original=new Bitmap(source))using(var b=original.Clone(new Rectangle(crop[0],crop[1],crop[2],crop[3]),PixelFormat.Format32bppArgb)){
   int w=b.Width,h=b.Height,n=w*h;var p=Read(b);var bg=new bool[n];var q=new Queue<int>();
   // Polygon trimaps protect white rice and interior highlights. Candidate
   // colour alone only classifies connected neutral background, never objects.
   Func<int,bool> candidate=i=>{int k=i*4,lo=Math.Min(p[k],Math.Min(p[k+1],p[k+2])),hi=Math.Max(p[k],Math.Max(p[k+1],p[k+2]));return lo>105&&hi-lo<(rice?10:23);};
   Action<int> push=i=>{if(i<0||i>=n||bg[i]||!candidate(i))return;bg[i]=true;q.Enqueue(i);};
   if(contours.Length>0){for(int y=0;y<h;y++)for(int x=0;x<w;x++){bool inside=false;foreach(var poly in contours)if(Inside(x+crop[0]+.5,y+crop[1]+.5,poly)){inside=true;break;}if(!inside){bg[y*w+x]=true;q.Enqueue(y*w+x);}}}
   else{for(int x=0;x<w;x++){push(x);push((h-1)*w+x);}for(int y=0;y<h;y++){push(y*w);push(y*w+w-1);}}
   // Tight hand-reviewed rice contours are authoritative: no colour flood
   // can eat into white grains. Other food contours permit neutral rim cleanup.
   if(!(rice&&contours.Length>0))while(q.Count>0){int i=q.Dequeue(),x=i%w,y=i/w;if(x>0)push(i-1);if(x<w-1)push(i+1);if(y>0)push(i-w);if(y<h-1)push(i+w);}
   var dist=new int[n];var bfs=new Queue<int>();for(int i=0;i<n;i++){dist[i]=bg[i]?0:999;if(bg[i])bfs.Enqueue(i);}while(bfs.Count>0){int i=bfs.Dequeue(),x=i%w,y=i/w;if(dist[i]>=5)continue;foreach(int d in new[]{-1,1,-w,w}){int j=i+d;if(j<0||j>=n||Math.Abs(j%w-x)+Math.Abs(j/w-y)!=1||dist[j]<=dist[i]+1)continue;dist[j]=dist[i]+1;bfs.Enqueue(j);}}
   var result=new byte[n*4];
   for(int i=0;i<n;i++){if(bg[i])continue;int k=i*4;double alpha=1;int x=i%w,y=i/w;double br=250,bgG=250,bb=250;
    if(dist[i]<=3){double weight=0;double sr=0,sg=0,sb=0;int best=-1;double score=1e12;
     for(int dy=-5;dy<=5;dy++)for(int dx=-5;dx<=5;dx++){int xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;int j=yy*w+xx,f=j*4;double d=1+dx*dx+dy*dy;if(bg[j]){double z=1/(d*d);weight+=z;sr+=p[f+2]*z;sg+=p[f+1]*z;sb+=p[f]*z;}else if(dist[j]>=3&&d<score){best=j;score=d;}}
     if(weight>0){br=sr/weight;bgG=sg/weight;bb=sb/weight;}
     if(best>=0){int f=best*4;double dr=p[f+2]-br,dg=p[f+1]-bgG,db=p[f]-bb,den=dr*dr+dg*dg+db*db;if(den>100)alpha=Math.Max(0,Math.Min(1,((p[k+2]-br)*dr+(p[k+1]-bgG)*dg+(p[k]-bb)*db)/den));}
     // Sub-pixel coverage on a hard manual contour, never an eroded silhouette.
     if(contours.Length>0&&dist[i]==1)alpha=Math.Min(alpha,.85);
    }
    if(alpha<.04)continue;result[k+3]=(byte)Math.Round(alpha*255);for(int c=0;c<3;c++){double back=c==0?bb:c==1?bgG:br;result[k+c]=(byte)Math.Max(0,Math.Min(255,Math.Round((p[k+c]-(1-alpha)*back)/alpha)));}
   }
   using(var cut=new Bitmap(w,h,PixelFormat.Format32bppArgb)){var d=cut.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(result,0,d.Scan0,result.Length);cut.UnlockBits(d);using(var target=new Bitmap(256,256,PixelFormat.Format32bppArgb))using(var g=Graphics.FromImage(target)){g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;float s=232f/Math.Max(w,h);g.DrawImage(cut,(256-w*s)/2,(256-h*s)/2,w*s,h*s);target.Save(output,ImageFormat.Png);}}
  }
 }
 public static int Actor(string path){using(var b=new Bitmap(path)){
  int w=b.Width,h=b.Height,n=w*h;var p=Read(b);b.Dispose();var o=(byte[])p.Clone();int changed=0;var seen=new bool[n];var component=new List<int>();var queue=new Queue<int>();
  // Detached JPEG floor fragments: semantic lower scene only, not hair,
  // fingers, rice or utensil reflections. Furniture remains connected.
  for(int start=0;start<n;start++)if(!seen[start]&&p[start*4+3]>0){component.Clear();queue.Enqueue(start);seen[start]=true;int minY=h;while(queue.Count>0){int i=queue.Dequeue(),x=i%w,y=i/w;component.Add(i);minY=Math.Min(minY,y);foreach(int d in new[]{-1,1,-w,w}){int j=i+d;if(j<0||j>=n||Math.Abs(j%w-x)+Math.Abs(j/w-y)!=1||seen[j]||p[j*4+3]==0)continue;seen[j]=true;queue.Enqueue(j);}}
   if(minY>h*.68&&component.Count<24*(w/688.0)*(w/688.0))foreach(int i in component){Array.Clear(o,i*4,4);changed++;}
  }
  // Fractional coverage at opaque shoe-mask boundaries removes the hard white
  // rim without changing white shoe interiors or broadening the alpha extent.
  for(int y=(int)(h*.62);y<h-1;y++)for(int x=1;x<w-1;x++){int i=y*w+x,k=i*4;if(o[k+3]!=255)continue;int lo=Math.Min(p[k],Math.Min(p[k+1],p[k+2])),hi=Math.Max(p[k],Math.Max(p[k+1],p[k+2]));if(lo<130||hi-lo>32)continue;int empty=0;foreach(int d in new[]{-1,1,-w,w})if(p[(i+d)*4+3]<8)empty++;if(empty==0)continue;
   // Limit to a one-pixel boundary. Keep sole and highlights; no global white deletion.
   o[k+3]=(byte)(empty>=2?160:220);changed++;
  }
  if(changed>0)Save(o,w,h,path);return changed;
 }}
}
