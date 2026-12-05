import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
const root='test-results/eating-clarity';mkdirSync(root,{recursive:true});
const config=JSON.parse(readFileSync('scripts/eating-matte-config.json','utf8').replace(/^\uFEFF/,''));
const manifest=JSON.parse(readFileSync('assets/eating-behaviour/frames/manifest.json','utf8').replace(/^\uFEFF/,''));
const protectedFiles=['index.html','index-preview.html','auth-bootstrap.js','edcloud-tool-auth.js','entry-loader.js','css/styles.css','css/eating.css','js/state.js','js/app.js','js/scenes.js','js/eating.js','js/eating-scenes.js','js/eating-timeline.js','js/audio.js'];
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');const before=Object.fromEntries(protectedFiles.map(p=>[p,hash(p)]));
for(const g of manifest.groups){assert.equal(hash('assets/eating-behaviour/'+g.source),g.sha256);for(const f of g.frames)assert.equal(hash('assets/eating-behaviour/frames/'+f.file),f.sha256);}
const server=createPreviewServer(8775);let b;const results={};
try{
 b=await browserSession('http://127.0.0.1:8775/index-preview.html?lang=ms',1920,1080);
 await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');await b.click('#eatingTab');
 results.pixels=await b.evaluate(`(async()=>{
 const assets=${JSON.stringify(config)};const records=[];
 const load=async path=>{const i=new Image();i.src='assets/eating-behaviour/'+path;await i.decode();return i;};
 const pixels=i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height).data;};
 for(const a of assets){const [source,cut]=await Promise.all([load(a.source),load(a.output)]),s=pixels(source),p=pixels(cut),w=cut.naturalWidth,h=cut.naturalHeight;let count=0,error=0,sourceGradient=0,cutGradient=0;
 for(let y=4;y<h-4;y+=2)for(let x=4;x<w-4;x+=2){let core=true;for(const dy of [-3,0,3])for(const dx of [-3,0,3])if(p[((y+dy)*w+x+dx)*4+3]<255)core=false;if(!core)continue;const sx=x-a.offset[0]+a.crop[0],sy=y-a.offset[1]+a.crop[1];if(sx<0||sy<0||sx>=source.naturalWidth-1||sy>=source.naturalHeight)continue;const k=(y*w+x)*4,f=(sy*source.naturalWidth+sx)*4;for(let c=0;c<3;c++){error+=Math.abs(p[k+c]-s[f+c]);sourceGradient+=Math.abs(s[f+c+4]-s[f+c]);cutGradient+=Math.abs(p[k+c+4]-p[k+c]);}count++;}
 records.push({id:a.id,source:[source.naturalWidth,source.naturalHeight],crop:a.crop.slice(2),output:[w,h],samples:count,meanInteriorRGBError:error/(count*3),interiorDetailRatio:cutGradient/sourceGradient});
 }return records;})()`);
 for(const p of results.pixels){assert.deepEqual(p.output,p.crop,'No processing downsampling');assert.ok(p.meanInteriorRGBError<3,p.id+' internal detail preserved');assert.ok(p.interiorDetailRatio>.95,p.id+' no interior smoothing');}
 results.states=[];
 async function save(id,state){const box=await b.evaluate('(()=>{const r=document.querySelector("#eatingStage").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');writeFileSync(`${root}/${id}-${state}.png`,Buffer.from((await b.call('Page.captureScreenshot',{clip:box,captureBeyondViewport:true})).data,'base64'));}
 for(const id of ['normal','fast','talking','running','jumping']){
  await b.click(`[data-behaviour="${id}"]`);await save(id,'idle');await b.click('#eatStart');await save(id,'start');
  await b.waitFor('DigestiveTool.getEatingState().elapsed>1.4');await save(id,'playing');
  const rendering=await b.evaluate(`(()=>{const s=DigestiveTool.getEatingState();return {id:${JSON.stringify(id)},...s,visibleFrames:[...document.querySelectorAll('[data-action-frame]')].filter(n=>getComputedStyle(n).display!=='none').length,canvas:document.querySelectorAll('#eatingStage canvas').length,filter:getComputedStyle(document.querySelector('#eatingPlacement')).filter,matrix:document.querySelector('#eatingPlacement').getScreenCTM().a,scene:document.querySelector('#eatingStage').getBoundingClientRect().toJSON()};})()`);
  const loaded=await b.evaluate(`(()=>{const g=[...document.querySelectorAll('[data-action-frame]')].find(n=>getComputedStyle(n).display!=='none');return [...g.querySelectorAll('image'),...document.querySelectorAll('#eatingFurniture')].map(n=>n.getAttribute('href'));})()`);
  assert.ok(loaded.every(path=>path.endsWith('?v='+manifest.revision)),'Only current versioned frames are displayed');rendering.loadedFrames=loaded;
  assert.equal(rendering.visibleFrames,1);assert.equal(rendering.canvas,0);assert.equal(rendering.filter,'none');results.states.push(rendering);
  await b.waitFor('DigestiveTool.getEatingState().phase==="feedback"',10000);
  await b.evaluate('if(document.querySelector("#eatingFeedbackDialog").open)document.querySelector("#eatingFeedbackDialog").close()');await save(id,'end');
  await b.click('#eatReset');await save(id,'reset');assert.equal(await b.evaluate('DigestiveTool.getEatingState().phase'),'idle');
  console.log('PASS '+id+': idle/start/playing/end/reset captured, one frame, no actor blur filter or low-resolution canvas');
 }
 results.version=manifest.revision;results.frameResponses=b.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.url.includes('/frames/')&&e.params.response.url.includes('?v='+manifest.revision)).map(e=>e.params.response.url);
 assert.equal(new Set(results.frameResponses).size,20,'All 20 newly generated, versioned frames preloaded');
 results.errors=b.errors;results.requests=b.requests;assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);
 assert.deepEqual(Object.fromEntries(protectedFiles.map(p=>[p,hash(p)])),before,'Diagnosis does not mutate runtime/layout/authentication');results.passed=true;
}catch(e){results.error=String(e.stack);console.error(e);process.exitCode=1;}
finally{writeFileSync(`${root}/results.json`,JSON.stringify(results,null,2));await b?.close();server.close();}
