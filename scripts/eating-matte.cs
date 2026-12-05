using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Collections.Generic;

// Offline semantic trimap + connected-region segmentation + local colour
// matting. No model download, generated pixels, global white deletion or resize.
public static class EatingMatte {
  static bool InPolygon(double x,double y,int[] points) {
    bool inside=false;int j=points.Length/2-1;
    for(int i=0;i<points.Length/2;j=i++)
      if((points[i*2+1]>y)!=(points[j*2+1]>y)&&x<(points[j*2]-points[i*2])*(y-points[i*2+1])/(points[j*2+1]-points[i*2+1])+points[i*2])inside=!inside;
    return inside;
  }
  static bool Within(double x,double y,int[][] polygons){foreach(var polygon in polygons)if(InPolygon(x,y,polygon))return true;return false;}
  static bool Ellipse(double x,double y,double cx,double cy,double rx,double ry){return (x-cx)*(x-cx)/(rx*rx)+(y-cy)*(y-cy)/(ry*ry)<1;}
  static int Clamp(double value){return Math.Max(0,Math.Min(255,(int)Math.Round(value)));}
  static double Luma(byte[] data,int width,int x,int y){int k=(y*width+x)*4;return (data[k]+data[k+1]+data[k+2])/3.0;}
  public static void Derivatives(string input,string bodyPath,string[] parts,int[][] polygons,string thumbnail,int[] bounds){
    using(var source=new Bitmap(input))using(var body=new Bitmap(input)){
      for(int i=0;i<parts.Length;i++)using(var layer=new Bitmap(source.Width,source.Height,PixelFormat.Format32bppArgb)){
        for(int y=0;y<source.Height;y++)for(int x=0;x<source.Width;x++)if(InPolygon(x,y,polygons[i])){layer.SetPixel(x,y,source.GetPixel(x,y));body.SetPixel(x,y,Color.FromArgb(0,0,0,0));}
        layer.Save(parts[i],ImageFormat.Png);
      }
      body.Save(bodyPath,ImageFormat.Png);
      using(var icon=new Bitmap(256,256,PixelFormat.Format32bppArgb))using(var g=Graphics.FromImage(icon)){
        float scale=240f/Math.Max(bounds[2],bounds[3]);g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
        g.DrawImage(source,new RectangleF((256-bounds[2]*scale)/2,(256-bounds[3]*scale)/2,bounds[2]*scale,bounds[3]*scale),new Rectangle(bounds[0],bounds[1],bounds[2],bounds[3]),GraphicsUnit.Pixel);icon.Save(thumbnail,ImageFormat.Png);
      }
    }
  }
  public static string Process(string input,string output,int[] crop,int[] offset,int units,string behaviour,bool isStatic,int[][] shoes,int[][] foreground,int[][] background,int[] seeds,string segmentationMask="",string diagnosticRoot="") {
    using(var original=new Bitmap(input))using(var image=original.Clone(new Rectangle(crop[0],crop[1],crop[2],crop[3]),PixelFormat.Format32bppArgb)) {
      int w=image.Width,h=image.Height,n=w*h;
      var data=image.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
      var source=new byte[n*4];Marshal.Copy(data.Scan0,source,0,source.Length);image.UnlockBits(data);
      var protect=new bool[n];var shoeRegion=new bool[n];var forcedBg=new bool[n];var candidate=new bool[n];var labels=new int[n];
      bool seated=behaviour=="normal"||behaviour=="fast"||behaviour=="talking";
      for(int y=0;y<h;y++)for(int x=0;x<w;x++) {
        int p=y*w+x,k=p*4;double nx=x/(double)units,ny=y/(double)units;
        int b=source[k],g=source[k+1],r=source[k+2],lo=Math.Min(r,Math.Min(g,b)),hi=Math.Max(r,Math.Max(g,b));
        shoeRegion[p]=Within(nx,ny,shoes);protect[p]=shoeRegion[p]||Within(nx,ny,foreground);
        if(!isStatic&&behaviour=="talking"&&Ellipse(nx,ny,395,173,57,42)&&b>r+4&&b>=g-2&&lo<244)protect[p]=true;
        // Static images retain their reviewed legacy trimap. New action frames
        // use per-frame food polygons: a broad fixed ellipse can include white
        // background above a plate when a replacement pose changes the food.
        if(seated&&isStatic){
          if(behaviour=="talking") {
            double cx=isStatic?284:303,fx=isStatic?412:450;
            if(Ellipse(nx,ny,cx,isStatic?196:205,40,12)||Ellipse(nx,ny,fx,isStatic?185:198,40,12))protect[p]=true;
            // Restore the original blue fabric, including neutral highlights;
            // white background inside the bounding region is not protected.
            double shirtX=isStatic?355:395;
            if(Ellipse(nx,ny,shirtX,isStatic?158:173,57,42)&&b>r+4&&b>=g-2&&lo<244)protect[p]=true;
          } else if(Ellipse(nx,ny,332,isStatic?194:204,40,isStatic?16:13))protect[p]=true;
        }
        // Below the feet, the source's neutral floor/shadow is a different
        // semantic class from shoes, skin and the warm wooden furniture.
        forcedBg[p]=(Within(nx,ny,background)&&lo>=160&&hi-lo<30)||(ny>295&&!protect[p]&&lo>=140&&hi-lo<34);
        bool warmMaterial=hi-lo>=38&&r>g+5&&g>b+7;
        candidate[p]=forcedBg[p]||(!protect[p]&&!warmMaterial&&lo>=135&&hi-lo<=(ny>240?28:16));
      }
      int nextLabel=0;var queue=new int[n];var remove=new List<bool>();remove.Add(false);var regions=new List<string>();
      for(int start=0;start<n;start++)if(candidate[start]&&labels[start]==0){
        int label=++nextLabel,head=0,tail=0,minX=w,minY=h,maxX=0,maxY=0;bool edge=false,forced=false;
        queue[tail++]=start;labels[start]=label;
        while(head<tail){int p=queue[head++],x=p%w,y=p/w;minX=Math.Min(minX,x);maxX=Math.Max(maxX,x);minY=Math.Min(minY,y);maxY=Math.Max(maxY,y);forced=forced||forcedBg[p];edge=edge||x==0||x==w-1||y==0||y==h-1;
          foreach(int d in new int[]{-1,1,-w,w}){int q=p+d;if(q<0||q>=n||Math.Abs(q%w-x)+Math.Abs(q/w-y)!=1||!candidate[q]||labels[q]!=0)continue;labels[q]=label;queue[tail++]=q;}
        }
        double area=tail/(double)(units*units),cy=(minY+maxY)/(2.0*units);
        bool backgroundRegion=edge||forced||(cy>220&&area>=8)||(cy<=220&&area>=36);
        for(int s=0;s+1<seeds.Length;s+=2){int sx=seeds[s]*units,sy=seeds[s+1]*units;if(sx>=0&&sx<w&&sy>=0&&sy<h&&labels[sy*w+sx]==label)backgroundRegion=true;}
        remove.Add(backgroundRegion);
        if(!edge&&area>=3)regions.Add("{\"label\":"+label+",\"area\":"+area.ToString(System.Globalization.CultureInfo.InvariantCulture)+",\"bounds\":["+minX/units+","+minY/units+","+(maxX-minX+1)/units+","+(maxY-minY+1)/units+"],\"removed\":"+(backgroundRegion?"true":"false")+"}");
      }
      var bg=new bool[n];for(int p=0;p<n;p++)bg[p]=labels[p]>0&&remove[labels[p]];
      // Distances form the trimap's unknown edge band; deep foreground pixels
      // (including eyes/rice/fabric) are copied exactly from the supplied JPEG.
      int maxBand=2*units;var distance=new int[n];int qHead=0,qTail=0;
      for(int p=0;p<n;p++){distance[p]=bg[p]?0:10000;if(bg[p])queue[qTail++]=p;}
      while(qHead<qTail){int p=queue[qHead++],x=p%w,y=p/w;if(distance[p]>=maxBand+3*units)continue;
        foreach(int d in new int[]{-1,1,-w,w}){int q=p+d;if(q<0||q>=n||Math.Abs(q%w-x)+Math.Abs(q/w-y)!=1||distance[q]<=distance[p]+1)continue;distance[q]=distance[p]+1;queue[qTail++]=q;}
      }
      if(diagnosticRoot!=""){
        var rgb=new byte[n*3];var trimap=new byte[n];
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
          int p=y*w+x,k=p*4;int r=source[k+2],g=source[k+1],b=source[k];rgb[p*3]=(byte)r;rgb[p*3+1]=(byte)g;rgb[p*3+2]=(byte)b;
          int lo=Math.Min(r,Math.Min(g,b)),hi=Math.Max(r,Math.Max(g,b));
          trimap[p]=(byte)(bg[p]?2:3);
          bool deepBg=bg[p];if(deepBg)for(int oy=-4*units;oy<=4*units&&deepBg;oy+=units)for(int ox=-4*units;ox<=4*units;ox+=units){int xx=x+ox,yy=y+oy;if(xx>=0&&yy>=0&&xx<w&&yy<h&&!bg[yy*w+xx]){deepBg=false;break;}}
          if(deepBg||x<units||y<units||x>=w-units||y>=h-units)trimap[p]=0;
          if(forcedBg[p])trimap[p]=0;
          if(bg[p]&&labels[p]>1&&remove[labels[p]])trimap[p]=0;
          if(!bg[p]&&distance[p]>2*units&&(hi-lo>38||lo<125))trimap[p]=1;
          if(!bg[p]&&protect[p]&&!shoeRegion[p]&&distance[p]>units)trimap[p]=1;
          bool nearShoe=false,shoeCore=shoeRegion[p];
          foreach(var poly in shoes){int minX=w,minY=h,maxX=0,maxY=0;for(int i=0;i<poly.Length;i+=2){minX=Math.Min(minX,poly[i]*units);minY=Math.Min(minY,poly[i+1]*units);maxX=Math.Max(maxX,poly[i]*units);maxY=Math.Max(maxY,poly[i+1]*units);}if(x>=minX-7*units&&x<=maxX+7*units&&y>=minY-7*units&&y<=maxY+7*units)nearShoe=true;}
          if(nearShoe)trimap[p]=(byte)(bg[p]?2:3);
          if(shoeCore)for(int oy=-2*units;oy<=2*units&&shoeCore;oy+=units)for(int ox=-2*units;ox<=2*units;ox+=units){int xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=w||yy>=h||!shoeRegion[yy*w+xx]){shoeCore=false;break;}}
          if(shoeCore&&lo<237)trimap[p]=1;
        }
        foreach(var polygon in shoes){double cx=0,cy=0;for(int i=0;i<polygon.Length;i+=2){cx+=polygon[i];cy+=polygon[i+1];}cx=cx/(polygon.Length/2)*units;cy=cy/(polygon.Length/2)*units;
          for(int oy=-units;oy<=units;oy++)for(int ox=-units;ox<=units;ox++){int xx=(int)cx+ox,yy=(int)cy+oy;if(xx>=0&&yy>=0&&xx<w&&yy<h)trimap[yy*w+xx]=1;}
        }
        System.IO.File.WriteAllBytes(diagnosticRoot+".rgb",rgb);System.IO.File.WriteAllBytes(diagnosticRoot+".trimap",trimap);
      }
      if(segmentationMask!=""){
        using(var segmented=new Bitmap(segmentationMask)){
          if(segmented.Width!=w||segmented.Height!=h)throw new Exception("Mask canvas differs from source crop");
          for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            int p=y*w+x,k=p*4,lo=Math.Min(source[k],Math.Min(source[k+1],source[k+2])),hi=Math.Max(source[k],Math.Max(source[k+1],source[k+2]));
            bg[p]=segmented.GetPixel(x,y).R<128||(Within(x/(double)units,y/(double)units,background)&&lo>=160&&hi-lo<30);
          }
        }
        // Refine the shoe/floor boundary against the original photograph's sole
        // edge. This removes retained cast-shadow strips without aligning feet
        // to a new ground line or changing jump height.
        foreach(var polygon in shoes){
          int minX=w,minY=h,maxX=0,maxY=0;for(int i=0;i<polygon.Length;i+=2){minX=Math.Min(minX,polygon[i]*units);maxX=Math.Max(maxX,polygon[i]*units);minY=Math.Min(minY,polygon[i+1]*units);maxY=Math.Max(maxY,polygon[i+1]*units);}
          for(int x=Math.Max(0,minX);x<=Math.Min(w-1,maxX);x++){
            int sole=-1;for(int y=Math.Max(units,minY+(maxY-minY)*3/5);y<=Math.Min(h-units-1,maxY+2*units);y++){
              double before=Luma(source,w,x,y-units),after=Luma(source,w,x,y+units);
              if(after-before>=17&&after>228&&before<235)sole=y;
            }
            if(sole<0)continue;
            for(int y=sole+units;y<=Math.Min(h-1,maxY+3*units);y++){
              int p=y*w+x,k=p*4,lo=Math.Min(source[k],Math.Min(source[k+1],source[k+2])),hi=Math.Max(source[k],Math.Max(source[k+1],source[k+2]));
              if(lo>=140&&hi-lo<34)bg[p]=true;
            }
          }
        }
        qHead=0;qTail=0;for(int p=0;p<n;p++){distance[p]=bg[p]?0:10000;if(bg[p])queue[qTail++]=p;}
        while(qHead<qTail){int p=queue[qHead++],x=p%w,y=p/w;if(distance[p]>=maxBand+3*units)continue;foreach(int d in new int[]{-1,1,-w,w}){int q=p+d;if(q<0||q>=n||Math.Abs(q%w-x)+Math.Abs(q/w-y)!=1||distance[q]<=distance[p]+1)continue;distance[q]=distance[p]+1;queue[qTail++]=q;}}
      }
      var outputBytes=new byte[n*4];int removedPixels=0,edgePixels=0;
      for(int y=0;y<h;y++)for(int x=0;x<w;x++){
        int p=y*w+x,k=p*4;if(bg[p]){removedPixels++;continue;}
        int band=shoeRegion[p]?maxBand:2*units;
        double alpha=1;double br=248,bgGreen=248,bb=248;
        int b=source[k],g=source[k+1],r=source[k+2];
        if(distance[p]<=band&&!shoeRegion[p]){
          // Local white/grey background estimation also removes the original
          // floor-shadow colour contaminating the rims of white shoes.
          double bgWeight=0,sr=0,sg=0,sb=0;int bgRadius=band+2*units;
          for(int oy=-bgRadius;oy<=bgRadius;oy++)for(int ox=-bgRadius;ox<=bgRadius;ox++){
            int xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=w||yy>=h)continue;int q=yy*w+xx;if(!bg[q])continue;
            double weight=1.0/Math.Pow(1+ox*ox+oy*oy,2);int f=q*4;bgWeight+=weight;sb+=source[f]*weight;sg+=source[f+1]*weight;sr+=source[f+2]*weight;
          }
          if(bgWeight>0){br=sr/bgWeight;bgGreen=sg/bgWeight;bb=sb/bgWeight;}
          double best=1e20;int fp=-1;int radius=band+3*units,localDepth=0;
          for(int oy=-radius;oy<=radius;oy++)for(int ox=-radius;ox<=radius;ox++){
            int xx=x+ox,yy=y+oy;if(xx>=0&&yy>=0&&xx<w&&yy<h&&!bg[yy*w+xx]&&(!shoeRegion[p]||shoeRegion[yy*w+xx]))localDepth=Math.Max(localDepth,Math.Min(band+units,distance[yy*w+xx]));
          }
          for(int oy=-radius;oy<=radius;oy++)for(int ox=-radius;ox<=radius;ox++){
            int xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=w||yy>=h)continue;int q=yy*w+xx;
            if(bg[q]||distance[q]<localDepth||(shoeRegion[p]&&!shoeRegion[q]))continue;
            int f=q*4;double db=bb-source[f],dg=bgGreen-source[f+1],dr=br-source[f+2];
            if(db*db+dg*dg+dr*dr<70)continue;
            double fit=((bb-b)*db+(bgGreen-g)*dg+(br-r)*dr)/(db*db+dg*dg+dr*dr);
            double colourError=Math.Pow((bb-b)-fit*db,2)+Math.Pow((bgGreen-g)-fit*dg,2)+Math.Pow((br-r)-fit*dr,2);
            double score=ox*ox+oy*oy+colourError*.12;if(score<best){best=score;fp=q;}
          }
          if(fp>=0){
            int f=fp*4;double fr=source[f+2],fg=source[f+1],fb=source[f];
            double dr=fr-br,dg=fg-bgGreen,db=fb-bb;
            alpha=Math.Max(0,Math.Min(1,((r-br)*dr+(g-bgGreen)*dg+(b-bb)*db)/(dr*dr+dg*dg+db*db)));
            // Preserve real foreground shading; only strongly background-like
            // edge colours receive very low alpha, rather than eroding a mask.
            if(alpha<.035)continue;
            r=Clamp((r-(1-alpha)*br)/alpha);g=Clamp((g-(1-alpha)*bgGreen)/alpha);b=Clamp((b-(1-alpha)*bb)/alpha);edgePixels++;
          }
        }
        int xxOut=x+offset[0],yyOut=y+offset[1];if(xxOut<0||yyOut<0||xxOut>=w||yyOut>=h)continue;int o=(yyOut*w+xxOut)*4;
        outputBytes[o]=(byte)b;outputBytes[o+1]=(byte)g;outputBytes[o+2]=(byte)r;outputBytes[o+3]=(byte)Clamp(alpha*255);
      }
      // A disconnected sub-pixel floor speck is not a finger, rice grain or
      // table leg. Only isolated tiny components entirely below y=295 qualify.
      var visited=new bool[n];
      for(int start=0;start<n;start++)if(!visited[start]&&outputBytes[start*4+3]>0){
        int head=0,tail=0,top=h;queue[tail++]=start;visited[start]=true;
        while(head<tail){int p=queue[head++],x=p%w,y=p/w;top=Math.Min(top,y);
          foreach(int d in new int[]{-1,1,-w,w}){int q=p+d;if(q<0||q>=n||Math.Abs(q%w-x)+Math.Abs(q/w-y)!=1||visited[q]||outputBytes[q*4+3]==0)continue;visited[q]=true;queue[tail++]=q;}
        }
        if(top>=295*units&&tail<12*units*units)for(int i=0;i<tail;i++){int k=queue[i]*4;outputBytes[k]=0;outputBytes[k+1]=0;outputBytes[k+2]=0;outputBytes[k+3]=0;}
      }
      using(var result=new Bitmap(w,h,PixelFormat.Format32bppArgb)){
        var target=result.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(outputBytes,0,target.Scan0,outputBytes.Length);result.UnlockBits(target);result.Save(output,ImageFormat.Png);
      }
      return "{\"removedPixels\":"+removedPixels+",\"refinedPixels\":"+edgePixels+",\"regions\":["+String.Join(",",regions)+"]}";
    }
  }
}
