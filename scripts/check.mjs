import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {dictionary,organs,languages} from '../js/content.js';
import {initialState,reduce,displayedIndex,needsFrame} from '../js/state.js';
import {scenes,overview} from '../js/scene-manifest.js';
assert.equal(spawnSync(process.execPath,['scripts/build-offline.mjs','--check']).status,0,'Local-file preview matches teaching sources');
for(const file of ['entry-loader.js','offline-preview.js'])assert.equal(spawnSync(process.execPath,['--check',file]).status,0,file);
for(const file of ['app.js','auth-bootstrap.js','auth-localization.js','edcloud-tool-auth.js','shared-components-loader.js','preview-bootstrap.js','config.js',...readdirSync('js').filter(f=>f.endsWith('.js')).map(f=>'js/'+f)])assert.equal(spawnSync(process.execPath,['--check',file]).status,0,file);
for(const [key,row] of Object.entries(dictionary))assert.ok(row.length===3&&row.every(v=>typeof v==='string'&&v.length),`Translation ${key}`);
assert.equal(organs.length,6);for(const organ of organs)for(const lang of languages)assert.ok(organ.name(lang)&&organ.fact(lang)&&organ.instruction(lang));
assert.equal(readdirSync('assets/source').length,9);
assert.equal(readdirSync('assets/food').length,15);
for(const food of ['grape','biscuit','rice'])for(const form of ['whole','fragments','bolus','mixture','residue']){
  const p=`assets/food/${food}-${form}.png`,b=readFileSync(p);assert.equal(b.readUInt32BE(16),256);assert.equal(b.readUInt32BE(20),256);assert.equal(b[25],6,p+' RGBA');
}
for(const scene of scenes)assert.ok(existsSync(scene.source));assert.ok(existsSync(overview.source));
const production=readFileSync('index.html','utf8'),preview=readFileSync('index-preview.html','utf8');
assert.ok(production.includes('src="entry-loader.js" data-entry="auth-bootstrap.js"'));
assert.ok(!production.includes('src="app.js"')&&!production.includes('src="preview-bootstrap.js"'));
assert.ok(preview.includes('data-entry="preview-bootstrap.js"')&&!preview.includes('id="authGate"'));
assert.ok(readFileSync('entry-loader.js','utf8').includes("location.protocol !== 'file:'"));
assert.ok(readFileSync('offline-preview.js','utf8').includes("if(location.protocol!=='file:')return"));
assert.ok(preview.includes('noindex,nofollow'));
const teachingMarkup=html=>html.slice(html.indexOf('<div class="page-shell"'),html.lastIndexOf('<script src="config.js"')).replace('<div class="page-shell" hidden>','<div class="page-shell" >');
assert.equal(teachingMarkup(production),teachingMarkup(preview),'Production and preview share identical teaching UI');
for(const html of [production,preview]) {
  for(const removed of ['data-activity','listenButton','schoolSelect','jaw-inset'])assert.ok(!html.includes(removed),'Removed UI: '+removed);
  assert.equal((html.match(/role="tab"/g)||[]).length,2,'Two activity tabs');
}
for(const file of ['js/app.js','js/audio.js','config.js','auth-localization.js'])assert.ok(!/speechSynthesis|SpeechSynthesisUtterance|schoolSelect|params\.get\('school'\)/.test(readFileSync(file,'utf8')),file+' has no removed logic');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
assert.equal(hash('edcloud-app-icon.png'),'c36f96800d6c6e29a9712d44fe5efc2f7a637badc573ac2f61ab79603dc9760a');
for(const [file,expected] of Object.entries({
  'auth-bootstrap.js':'0279bd62050a0f61f863e002feec52d35580ae93c33ed92d2a663d08af5b4f41',
  'edcloud-tool-auth.js':'bdc3c65f5bd5b596ce8259fbbe323b90e30203642d4345983b7204eace6df761',
  'shared-components-loader.js':'455f9d441d9e3ab34822140ae221395b871da97d6f75464b6d22b452287093e1'
}))assert.equal(hash(file),expected,'Preserved upstream module '+file);
for(const [file,expected] of Object.entries({
  'js/state.js':'0913dc1871e9becc73a3465db1be446a0eb011bd9bdbc666e8701b637d9d0950',
  'js/scenes.js':'362ea003841860aa1ca34b7f798b24adf294b1c058ffccac59b3abab312a07bc',
  'js/scene-manifest.js':'443d9ee4ea672d91fb360841169ba964d8091cceed5f382b4691b73e77a6eb96'
}))assert.equal(hash(file),expected,'Reviewed digestion synchronization baseline: '+file);
const eatingManifest=JSON.parse(readFileSync('assets/eating-behaviour/processed/manifest.json','utf8').replace(/^\uFEFF/,''));
assert.equal(eatingManifest.originals.length,6);
for(const original of eatingManifest.originals)assert.equal(hash('assets/eating-behaviour/'+original.file),original.sha256);
for(const character of eatingManifest.characters){
  for(const suffix of ['','-body',...character.parts.map(p=>'-'+p.id)]){
    const file=`assets/eating-behaviour/processed/${character.id}${suffix}.png`,bytes=readFileSync(file);
    assert.equal(bytes.readUInt32BE(16),1376);assert.equal(bytes.readUInt32BE(20),768);assert.equal(bytes[25],6);
  }
}
if(existsSync('.reference/geometry'))for(const p of ['edcloud-tool-auth.js','auth-bootstrap.js','shared-components-loader.js'])assert.equal(hash(p),hash('.reference/geometry/'+p),p+' unchanged reference');
const frameManifest=JSON.parse(readFileSync('assets/eating-behaviour/frames/manifest.json','utf8').replace(/^\uFEFF/,''));
assert.equal(frameManifest.groups.length,5);assert.equal(frameManifest.scale,1);
for(const group of frameManifest.groups){
  assert.equal(hash('assets/eating-behaviour/'+group.source),group.sha256,'Original sprite sheet '+group.id);
  assert.equal(group.frames.length,4);
  for(const [index,frame] of group.frames.entries()){
    const bytes=readFileSync('assets/eating-behaviour/frames/'+frame.file);
    assert.equal(hash('assets/eating-behaviour/frames/'+frame.file),frame.sha256,'Published frame matches the current source build');
    assert.equal(bytes.readUInt32BE(16),688);assert.equal(bytes.readUInt32BE(20),384);assert.equal(bytes[25],6);
    assert.deepEqual(frame.crop,[(index%2)*688,Math.floor(index/2)*384,688,384]);
  }
  if(group.id==='jumping')assert.ok(group.frames.every(frame=>frame.translation[1]===0),'Jump height preserved');
}
assert.ok(readFileSync('js/eating-assets.js','utf8').includes(frameManifest.revision),'Runtime revision matches all published frames');
for(const food of ['grape','biscuit','rice']) {
  let s=initialState();
  for(let organ=0;organ<6;organ++){s=reduce(s,{type:'ORGAN',value:organ});assert.equal(displayedIndex(s),organ);assert.equal(s.stageIndex,0);assert.equal(s.progress,0);assert.equal(s.fed,false);}
  s=reduce(s,{type:'SELECT',value:food});s=reduce(s,{type:'FEED'});assert.equal(displayedIndex(s),0);
  assert.equal(reduce(s,{type:'ORGAN',value:5}).reviewIndex,null,'Cannot explore locked future stage');
  assert.equal(reduce(s,{type:'NEXT'}).stageIndex,0,'Cannot skip stage');
  for(let i=0;i<5;i++)s=reduce(s,{type:'CHEW'});
  assert.equal(s.progress,1);
  for(let stage=1;stage<6;stage++) {
    s=reduce(s,{type:'NEXT'});assert.equal(s.stageIndex,stage);
    s=reduce(s,{type:stage<3?'HOLD':'RUN',value:true});
    s=reduce(s,{type:'TICK',dt:.08});const p=s.progress;s=reduce(s,{type:'PAUSE'});s=reduce(s,{type:'TICK',dt:.08});assert.equal(s.progress,p,'Pause exact progress');s=reduce(s,{type:'RESUME'});
    if(stage<3)s=reduce(s,{type:'HOLD',value:true});
    for(let i=0;i<120;i++)s=reduce(s,{type:'TICK',dt:.08});assert.equal(s.progress,1);
  }
  assert.ok(s.completed);assert.equal(s.history.filter(Boolean).length,6);
  const result=JSON.stringify({...s,reviewIndex:null});
  s=reduce(s,{type:'PREVIOUS'});assert.equal(s.stageIndex,5);assert.equal(s.reviewIndex,4);assert.equal(s.progress,1);assert.equal(s.completed,true);assert.equal(needsFrame(s),false);
  s=reduce(s,{type:'TICK',dt:.08});s=reduce(s,{type:'RETURN_CURRENT'});assert.equal(JSON.stringify(s),result,'Review preserves experiment');
  s=reduce(s,{type:'RESET'});assert.equal(s.foodSelected,'grape');assert.equal(s.fed,false);
}
console.log(`PASS: syntax; ${Object.keys(dictionary).length} three-language entries; all 9 sources / 15 food sprites / 20 action frames; original source hashes; official logo and protected entry; two tabs; free exploration, locked future stages and non-destructive review; all foods through six stages.`);


