// Optional offline mask preparation. OpenCV is never imported by the app.
// Supply the official OpenCV 4.x CommonJS build locally; no image is uploaded.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {deflateSync} from 'node:zlib';
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,bytes){const label=Buffer.from(type),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(bytes.length);let sum=0xffffffff;for(const b of Buffer.concat([label,bytes]))sum=crcTable[(sum^b)&255]^(sum>>>8);crc.writeUInt32BE((sum^0xffffffff)>>>0);return Buffer.concat([size,label,bytes,crc]);}
function writeMask(path,pixels,width,height){const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;const scan=Buffer.alloc(height*(width+1));for(let y=0;y<height;y++)pixels.copy(scan,y*(width+1)+1,y*width,(y+1)*width);writeFileSync(path,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]));}
const config=JSON.parse(readFileSync('scripts/eating-matte-config.json','utf8').replace(/^\uFEFF/,''));
if(process.argv[2]==='--convert-existing'){
  const root=process.argv[3]||'.tools/graph-masks';for(const asset of config){const [, ,w,h]=asset.crop,pgm=readFileSync(`${root}/${asset.id}.pgm`);writeMask(`${root}/${asset.id}.png`,pgm.subarray(pgm.length-w*h),w,h);}process.exit();
}
const require=createRequire(import.meta.url),cv=require(resolve(process.argv[2]||'.tools/opencv.cjs'));
await new Promise(resolve=>{if(cv.Mat)resolve();else cv.onRuntimeInitialized=resolve;});
const inputRoot=process.argv[3]||'.tools/matte-candidate',outputRoot=process.argv[4]||'.tools/graph-masks';mkdirSync(outputRoot,{recursive:true});
for(const asset of config){
  if(process.argv.includes('--frames-only')&&asset.id.endsWith('-static'))continue;
  const [, ,width,height]=asset.crop,bytes=readFileSync(`${inputRoot}/${asset.id}.rgb`),initial=readFileSync(`${inputRoot}/${asset.id}.trimap`);
  const rgb=cv.matFromArray(height,width,cv.CV_8UC3,bytes),mask=cv.matFromArray(height,width,cv.CV_8UC1,initial),bg=new cv.Mat(),fg=new cv.Mat();
  cv.setRNGSeed(1973);cv.grabCut(rgb,mask,new cv.Rect(0,0,1,1),bg,fg,4,cv.GC_INIT_WITH_MASK);
  const pixels=Buffer.alloc(width*height);for(let i=0;i<pixels.length;i++)pixels[i]=(mask.data[i]===cv.GC_FGD||mask.data[i]===cv.GC_PR_FGD)?255:0;
  writeMask(`${outputRoot}/${asset.id}.png`,pixels,width,height);
  rgb.delete();mask.delete();bg.delete();fg.delete();console.log('Segmented '+asset.id);
}
