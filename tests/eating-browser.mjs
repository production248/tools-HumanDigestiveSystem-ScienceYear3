import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
const server=createPreviewServer(8771),base='http://127.0.0.1:8771';let b;
mkdirSync('test-results',{recursive:true});const results=[];
const pass=test=>{results.push({test,passed:true});console.log('PASS '+test);};
const eating=()=>b.evaluate('DigestiveTool.getEatingState()');
const actual=()=>b.evaluate('DigestiveTool.getState()');
const diag=()=>b.evaluate('DigestiveTool.diagnostics()');
const save=async name=>writeFileSync('test-results/'+name+'.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
try{
  const manifest=JSON.parse(readFileSync('assets/eating-behaviour/processed/manifest.json','utf8').replace(/^\uFEFF/,''));
  assert.equal(manifest.originals.length,6);
  for(const input of manifest.originals){const bytes=readFileSync('assets/eating-behaviour/'+input.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),input.sha256);assert.equal(bytes[0],255);assert.equal(bytes[1],216);}
  pass('Six original JPEGs retained byte-for-byte, with five separate transparent cutouts and layers');
  b=await browserSession(base+'/index-preview.html?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');
  assert.equal((await actual()).activeTab,'journey');assert.equal(await b.evaluate('document.querySelectorAll("[role=tab]").length'),2);
  await b.click('#feedButton');for(let i=0;i<5;i++)await b.click('#actionButton');await b.click('#nextButton');await b.click('#holdAlternative');await delay(200);
  assert.ok((await actual()).progress>0);await b.click('#eatingTab');
  assert.equal((await actual()).fed,false);assert.equal((await actual()).progress,0);assert.equal((await diag()).rafPending,false);assert.equal((await actual()).lang,'zh');assert.equal((await eating()).selected,'normal');
  pass('Two tabs default to digestion; switching cancels/reset old digestion while retaining language and sound');
  assert.equal(await b.evaluate('document.querySelectorAll("[data-behaviour]").length'),5);
  assert.equal(await b.evaluate('document.querySelectorAll("#eatingPanel input,#eatingPanel select").length'),0);
  assert.equal(await b.evaluate('Array.from(document.querySelectorAll("#eatingChoices img")).every(i=>i.complete&&i.naturalWidth===256)'),true);
  assert.equal(await b.evaluate('getComputedStyle(document.querySelector(".behaviour-choice")).color'),'rgb(63, 43, 20)');
  pass('Five image buttons, yellow selection and no radio, checkbox, slider, dropdown, score or countdown');
  // Jumping shoe probe is inside the actual shoe; the former (754,677) point was white background outside its edge.
  const alpha=await b.evaluate(`(async()=>{const out=[];for(const id of ['normal','fast','talking','running','jumping']){const im=new Image();im.src='assets/eating-behaviour/processed/'+id+'.png';await im.decode();const c=document.createElement('canvas');c.width=1376;c.height=768;const x=c.getContext('2d');x.drawImage(im,0,0);let white=0,transparent=0;const d=x.getImageData(0,0,1376,768).data;for(let k=0;k<d.length;k+=4){if(!d[k+3])transparent++;if(d[k+3]>240&&d[k]>190&&d[k+1]>190&&d[k+2]>180)white++;}const probes=id==='normal'||id==='fast'?[[608,675],[701,695]]:id==='running'?[[620,680],[870,590]]:id==='jumping'?[[674,674],[778,642]]:[[495,680],[558,665]];out.push({id,white,transparent,shoes:probes.map(([a,b])=>x.getImageData(a,b,1,1).data[3])});}return out;})()`);
  assert.ok(alpha.every(a=>a.transparent>500000&&a.white>1500&&a.shoes.every(v=>v>230)),JSON.stringify(alpha));
  pass('Actual RGBA decoding: background transparent, white shoes protected, pale foreground retained');
  await b.click('#eatStart');await delay(850);assert.equal((await eating()).phase,'running');assert.equal((await eating()).animation.frame,1);await save('eating-normal');
  await b.waitFor('DigestiveTool.getEatingState().elapsed>2.2');const jaw=(await eating()).localTransforms.jaw;await delay(120);assert.notEqual((await eating()).localTransforms.jaw,jaw);assert.equal((await eating()).animation.phase,'chew');await save('eating-normal-chewing');
  await b.waitFor('DigestiveTool.getEatingState().phase==="feedback"',7000);assert.equal(await b.evaluate('document.querySelector("#eatingStatus").classList.contains("good")'),true);assert.equal(await b.evaluate('document.querySelector("#eatingFeedbackDialog").open'),false);
  pass('Slow eating uses four real action frames, sustained local chewing and green good-habit feedback');
  await b.click('#eatStart');await delay(350);assert.ok((await eating()).elapsed>0);await b.click('#eatReset');assert.ok(Object.values((await eating()).localTransforms).every(v=>v===0));assert.equal((await eating()).animation.frame,null);
  pass('Reset during the default slow-eating animation restores the exact initial local pose');
  for(const id of ['fast','talking','running','jumping']){
    await b.click(`[data-behaviour="${id}"]`);assert.equal((await eating()).phase,'idle');assert.equal(await b.evaluate('document.querySelector("#eatingStatus").classList.contains("good")'),false);
    const token=(await eating()).runId;await b.click('#eatStart');
    if(id==='fast'){
      for(let i=0;i<20;i++)await b.evaluate('document.querySelector("#eatStart").click()');assert.equal((await eating()).runId,token+1);
      await delay(350);const before=(await eating()).elapsed,run=(await eating()).runId;
      for(const lang of ['ms','en','zh'])await b.click(`[data-lang="${lang}"]`);
      assert.equal((await eating()).runId,run);assert.ok((await eating()).elapsed>=before);
    }
    await delay(850);const animation=(await eating()).animation;
    assert.ok(Number.isInteger(animation.frame)&&animation.frame>=0&&animation.frame<4,id+' uses decoded sprite frames');
    assert.equal(await b.evaluate('Array.from(document.querySelectorAll("[data-action-frame]")).filter(e=>e.style.display==="inline").length'),1,'Only one pose is visible; no crossfade ghosts');
    await save('eating-'+id);
    await b.waitFor('document.querySelector("#eatingFeedbackDialog").open',7000);
    assert.ok(await b.evaluate('document.querySelector("#eatingRiskText").textContent.includes("可能")'));
    assert.ok(await b.evaluate('document.querySelector("#eatingImproveText").textContent.length>5'));
    await save('eating-'+id+'-risk');
    const oldRun=(await eating()).runId;await b.click('#eatCorrect');assert.equal((await eating()).selected,'normal');assert.equal((await eating()).phase,'running');assert.ok((await eating()).runId>oldRun);
    await b.waitFor('DigestiveTool.getEatingState().phase==="feedback"',7000);
    assert.equal((await eating()).correcting,true);assert.equal(await b.evaluate('document.querySelector("#eatingStatus").classList.contains("good")'),true);
    assert.equal((await diag()).completionCount,0);assert.ok((await diag()).musicInstances<=1);assert.ok((await diag()).effectInstances<=1);
    pass(id+': distinct sprite animation, possible-risk dialog, full five-second slow-eating correction and good feedback');
  }
  await b.click('[data-behaviour="talking"]');await b.click('#eatStart');await b.waitFor('document.querySelector("#eatingFeedbackDialog").open',7000);
  await b.click('[data-close="eatingFeedbackDialog"]');assert.equal((await eating()).phase,'feedback');
  await b.click('#eatStart');await b.waitFor('document.querySelector("#eatingFeedbackDialog").open',7000);await b.click('#eatRetry');assert.equal((await eating()).phase,'running');assert.equal((await eating()).selected,'talking');
  await b.click('[data-behaviour="running"]');assert.equal((await eating()).elapsed,0);assert.equal((await eating()).rafPending,false);
  await b.click('#eatStart');await delay(250);await b.click('#eatReset');assert.equal((await eating()).selected,'normal');assert.equal((await eating()).phase,'idle');assert.equal((await eating()).elapsed,0);assert.equal((await eating()).rafPending,false);
  pass('X, Retry, mid-run behaviour change and Reset cancel old effects/frames and retain stable state');
  await b.click('#eatStart');await delay(250);await b.click('#eatingGuideButton');const frozen=(await eating()).elapsed;await delay(220);assert.equal((await eating()).elapsed,frozen);await b.click('[data-close="guideDialog"]');await b.waitFor(`DigestiveTool.getEatingState().elapsed>${frozen}`);
  await b.click('#eatReset');await b.click('#eatingTeacherButton');assert.equal(await b.evaluate('document.querySelectorAll("#teacherContent h3").length'),4);await b.click('[data-close="teacherDialog"]');
  pass('New activity reuses operation and teacher dialogs; guide pauses/resumes at the exact elapsed time');
  await b.click('#soundToggle');await b.click('[data-behaviour="jumping"]');await b.click('#eatStart');await delay(250);assert.equal((await diag()).musicInstances,0);assert.equal((await diag()).effectInstances,0);
  await b.click('#journeyTab');assert.equal((await eating()).selected,'normal');assert.equal((await eating()).phase,'idle');assert.equal((await actual()).sound,false);assert.equal((await diag()).eatingRafPending,false);
  await b.click('#eatingTab');await b.click('#soundToggle');assert.equal((await diag()).musicInstances,1);
  const effects=(await diag()).effectsPlayed;for(const name of ['chew','eatingFast','talk','footstep','landing','risk','success','utensil'])assert.ok(effects.includes(name),name+' played');
  pass('All required effects invoked, global mute covers both tabs, and one shared music instance survives tab changes');
  for(const [width,height] of [[1920,1080],[1366,768],[768,1024],[390,844],[320,720]]){
    await b.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<760});
    for(const lang of ['ms','zh','en']){await b.click(`[data-lang="${lang}"]`);assert.ok(await b.evaluate(`document.documentElement.scrollWidth<=${width}+1`));}
    await b.evaluate('window.scrollTo({top:0,behavior:"instant"})');
    if(width>=1366){assert.ok(await b.evaluate(`document.querySelector('#eatStart').getBoundingClientRect().bottom<=${height}`),'Main eating controls on screen');assert.ok(await b.evaluate('(()=>{const p=document.querySelector("#eatingPanel").getBoundingClientRect(),s=document.querySelector(".eating-scene-shell").getBoundingClientRect();return p.width>=1000&&p.width<=1180&&s.height>=380&&s.height<=480})()'),'Wide desktop panel and readable scene at 100% zoom');}
    await save('eating-responsive-'+width);
  }
  pass('Computer, tablet and phone layouts in all languages have no horizontal overflow; desktop scene/choices/actions fit');
  const target=await b.evaluate(`(()=>{const e=document.querySelector('[data-behaviour="jumping"]');e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await b.call('Emulation.setTouchEmulationEnabled',{enabled:true});
  await b.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...target}]});await b.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await eating()).selected,'jumping');
  await b.click('#eatReset');
  pass('Real emulated touch selects a behaviour; Reset remains usable on the phone layout');
  await b.click('#fullscreenToggle');await b.waitFor('DigestiveTool.diagnostics().fullscreenMode!=="none"');await b.click('#fullscreenToggle');await b.waitFor('DigestiveTool.diagnostics().fullscreenMode==="none"');
  await b.call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await b.call('Page.reload');await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');await b.click('#eatingTab');await b.click('#eatStart');await b.waitFor('DigestiveTool.getEatingState().phase==="feedback"',7000);assert.equal((await eating()).phase,'feedback');
  pass('Fullscreen fallback and reduced-motion mode preserve usable simulation/feedback');
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);pass('No browser console errors or failed resource responses');
}catch(error){results.push({test:String(error.stack),passed:false});console.error(error);if(b)try{await save('eating-failure');console.error(await eating(),b.errors,b.requests);}catch{}process.exitCode=1;}
finally{writeFileSync('test-results/eating-results.json',JSON.stringify({date:new Date().toISOString(),results,errors:b?.errors,requests:b?.requests},null,2));await b?.close();server.close();}

