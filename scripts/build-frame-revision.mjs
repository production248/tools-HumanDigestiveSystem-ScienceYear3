import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const path='assets/eating-behaviour/frames/manifest.json';
const manifest=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const config=JSON.parse(readFileSync('scripts/eating-matte-config.json','utf8').replace(/^\uFEFF/,''));
const maskPath='scripts/eating-masks/manifest.json';
const masks=JSON.parse(readFileSync(maskPath,'utf8').replace(/^\uFEFF/,''));
for(const group of manifest.groups){
 group.sha256=hash(readFileSync('assets/eating-behaviour/'+group.source));
 for(const f of group.frames){f.sha256=hash(readFileSync('assets/eating-behaviour/frames/'+f.file));const a=config.find(a=>a.output==='frames/'+f.file);f.protectedShoes=a.shoes;}
}
for(const a of config.filter(a=>!a.id.endsWith('-static'))){
 const record=masks.assets.find(r=>r.id===a.id);Object.assign(record,{sourceSHA256:hash(readFileSync('assets/eating-behaviour/'+a.source)),maskSHA256:hash(readFileSync('scripts/eating-masks/'+a.id+'.png'))});
}
manifest.revision=hash(Buffer.from(JSON.stringify(manifest.groups))).slice(0,16);
manifest.processing='Native source crops; fresh semantic GrabCut trimaps, per-frame white foreground protection and narrow-band colour matting. No resizing/sharpening.';
writeFileSync(path,JSON.stringify(manifest,null,2)+'\n');writeFileSync(maskPath,JSON.stringify(masks,null,2)+'\n');
writeFileSync('js/eating-assets.js',`// Generated from the current source JPGs and all 20 processed PNG hashes.\nexport const eatingFrameRevision='${manifest.revision}';\nexport const eatingFrameSource=(id,frame)=>\x60assets/eating-behaviour/frames/\x24{id}-\x24{frame}.png?v=\x24{eatingFrameRevision}\x60;\n`);
console.log('Frame revision '+manifest.revision);
